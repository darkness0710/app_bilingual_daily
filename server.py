"""Bilingual Daily — server local (chỉ dùng thư viện chuẩn của Python).

Chạy:  python server.py      (hoặc bấm đúp start.bat)
- Phục vụ giao diện ở http://localhost:8765/
- Lưu tiến độ, thẻ từ, bài làm ra file trong data/ (không phụ thuộc trình duyệt,
  và Claude Code đọc được để ra bài / chấm bài).
"""
from __future__ import annotations

import json
import os
import re
import sys
import threading
import webbrowser
from datetime import date
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
LESSONS = DATA / "lessons"
TESTS = DATA / "tests"
PORT = int(os.environ.get("BD_PORT", "8765"))

DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
LANG_RE = re.compile(r"^(en|ja)$")
TEST_ID_RE = re.compile(r"^[0-9a-z-]{3,60}$")
SUBMISSION_RE = re.compile(r"^(writing|speaking|bilingual)-(en|ja)\.md$")
FEEDBACK_RE = re.compile(r"^feedback-(writing|speaking)-(en|ja)\.md$")
MAX_BODY = 20 * 1024 * 1024  # 20 MB (ghi âm)


def day_dir(d: str) -> Path:
    return LESSONS / d[:7] / d


def read_json(path: Path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return default


def write_atomic(path: Path, data: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_bytes(data)
    os.replace(tmp, path)


def list_lesson_dates() -> list[str]:
    if not LESSONS.exists():
        return []
    out = []
    for f in LESSONS.glob("*/*/lesson.json"):
        if DATE_RE.match(f.parent.name):
            out.append(f.parent.name)
    return sorted(out)


def list_tests() -> list[dict]:
    if not TESTS.exists():
        return []
    out = []
    for d in sorted(TESTS.iterdir()):
        if not d.is_dir():
            continue
        langs = sorted(p.stem.split("-", 1)[1] for p in d.glob("test-*.json"))
        if langs:
            results = {lg: read_json(d / f"result-{lg}.json", None) for lg in langs}
            out.append({"id": d.name, "langs": langs, "results": results})
    return out


class Handler(SimpleHTTPRequestHandler):
    server_version = "BilingualDaily/2"

    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT), **kw)

    # Gọn log: chỉ in lỗi
    def log_message(self, fmt, *args):
        if args and str(args[1]).startswith(("4", "5")):
            sys.stderr.write("%s\n" % (fmt % args))

    # ---------- helpers ----------
    def send_json(self, obj, status=HTTPStatus.OK):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def send_text(self, text: str, status=HTTPStatus.OK):
        body = text.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def fail(self, status, msg):
        self.send_json({"error": msg}, status)

    def read_body(self) -> bytes:
        n = int(self.headers.get("Content-Length") or 0)
        if n > MAX_BODY:
            raise ValueError("body too large")
        return self.rfile.read(n)

    def end_headers(self):
        # Không cache file giao diện/dữ liệu để F5 luôn thấy bản mới
        if not self.path.startswith("/api/"):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    # ---------- routing ----------
    def parts(self):
        ps = [unquote(p) for p in urlparse(self.path).path.split("/") if p]
        # Chặn thoát ra ngoài thư mục (../, \, ổ đĩa)
        if any(p == "." or ".." in p or "/" in p or "\\" in p or ":" in p for p in ps):
            return ["__blocked__"]
        return ps

    def do_GET(self):
        p = self.parts()
        if not p:
            self.send_response(HTTPStatus.FOUND)
            self.send_header("Location", "/app/")
            self.end_headers()
            return
        if p[0] == "api":
            return self.api_get(p[1:])
        if p[0] not in ("app", "data"):
            return self.fail(HTTPStatus.NOT_FOUND, "not found")
        return super().do_GET()

    def do_HEAD(self):
        p = self.parts()
        if not p or p[0] not in ("app", "data"):
            return self.fail(HTTPStatus.NOT_FOUND, "not found")
        return super().do_HEAD()

    def do_PUT(self):
        p = self.parts()
        if not p or p[0] != "api":
            return self.fail(HTTPStatus.NOT_FOUND, "not found")
        try:
            body = self.read_body()
        except ValueError as e:
            return self.fail(HTTPStatus.REQUEST_ENTITY_TOO_LARGE, str(e))
        return self.api_put(p[1:], body)

    do_POST = do_PUT

    # ---------- API ----------
    def api_get(self, p):
        if p == ["state"]:
            return self.send_json({
                "today": date.today().isoformat(),
                "lessons": list_lesson_dates(),
                "tests": list_tests(),
            })
        if p == ["curriculum"]:
            return self.send_json(read_json(DATA / "curriculum.json", {}))
        if p == ["progress"]:
            return self.send_json(read_json(DATA / "progress.json", {"days": {}}))
        if p == ["cards"]:
            return self.send_json(read_json(DATA / "cards.json", None))
        if len(p) == 2 and p[0] == "lesson" and DATE_RE.match(p[1]):
            f = day_dir(p[1]) / "lesson.json"
            return self.send_json(read_json(f, None)) if f.exists() else self.fail(HTTPStatus.NOT_FOUND, "no lesson")
        if len(p) == 3 and p[0] == "file" and DATE_RE.match(p[1]) and (SUBMISSION_RE.match(p[2]) or FEEDBACK_RE.match(p[2])):
            f = day_dir(p[1]) / "submissions" / p[2]
            return self.send_text(f.read_text(encoding="utf-8")) if f.exists() else self.fail(HTTPStatus.NOT_FOUND, "no file")
        if len(p) == 3 and p[0] == "test" and TEST_ID_RE.match(p[1]) and LANG_RE.match(p[2]):
            f = TESTS / p[1] / f"test-{p[2]}.json"
            return self.send_json(read_json(f, None)) if f.exists() else self.fail(HTTPStatus.NOT_FOUND, "no test")
        return self.fail(HTTPStatus.NOT_FOUND, "unknown api")

    def api_put(self, p, body: bytes):
        def as_json():
            return json.dumps(json.loads(body.decode("utf-8")), ensure_ascii=False, indent=1).encode("utf-8")
        try:
            if p == ["progress"]:
                write_atomic(DATA / "progress.json", as_json())
            elif p == ["cards"]:
                write_atomic(DATA / "cards.json", as_json())
            elif len(p) == 3 and p[0] == "submission" and DATE_RE.match(p[1]) and SUBMISSION_RE.match(p[2]):
                write_atomic(day_dir(p[1]) / "submissions" / p[2], body)
            elif len(p) == 3 and p[0] == "audio" and DATE_RE.match(p[1]) and LANG_RE.match(p[2]):
                write_atomic(day_dir(p[1]) / "submissions" / f"speaking-{p[2]}.webm", body)
            elif len(p) == 3 and p[0] == "test-result" and TEST_ID_RE.match(p[1]) and LANG_RE.match(p[2]):
                write_atomic(TESTS / p[1] / f"result-{p[2]}.json", as_json())
            else:
                return self.fail(HTTPStatus.NOT_FOUND, "unknown api")
        except (json.JSONDecodeError, UnicodeDecodeError):
            return self.fail(HTTPStatus.BAD_REQUEST, "invalid json")
        return self.send_json({"ok": True})


def main():
    # Console Windows mặc định không in được tiếng Việt → ép UTF-8 (không lỗi nếu không hỗ trợ)
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError):
            pass
    url = f"http://localhost:{PORT}/app/"
    try:
        httpd = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    except OSError:
        print(f"Cổng {PORT} đang được dùng (có thể app đã chạy sẵn). Mở {url}")
        webbrowser.open(url)
        return
    print(f"Bilingual Daily đang chạy: {url}")
    print("Giữ cửa sổ này mở khi học. Nhấn Ctrl+C để tắt.")
    if "--no-open" not in sys.argv:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nĐã tắt.")


if __name__ == "__main__":
    main()
