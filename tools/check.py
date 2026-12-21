"""Kiểm tra định dạng bài học / đề kiểm tra.

  python tools/check.py                 # kiểm tra tất cả
  python tools/check.py 2026-12-22      # chỉ bài ngày đó
  python tools/check.py plans           # chỉ kế hoạch tuần (data/plans/*.json)
Thoát với mã 1 nếu có lỗi (AI dùng để tự sửa sau khi tạo bài).
"""
import datetime as dt
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
errors: list[str] = []


def err(where, msg):
    errors.append(f"{where}: {msg}")


def need(obj, keys, where):
    for k in keys:
        if k not in obj or obj[k] in (None, "", []):
            err(where, f"thiếu '{k}'")


def check_q(q, where, with_tr):
    need(q, ["q", "o", "a", "explain"], where)
    if len(q.get("o", [])) != 4:
        err(where, "cần đúng 4 phương án")
    if not isinstance(q.get("a"), int) or not 0 <= q["a"] <= 3:
        err(where, "'a' phải là số 0–3")
    if with_tr:
        if not q.get("q_tr"):
            err(where, "thiếu 'q_tr'")
        if len(q.get("o_tr", [])) != 4:
            err(where, "'o_tr' cần đủ 4 bản dịch")


def check_answers_spread(items, where):
    if len(items) >= 4 and len({q.get("a") for q in items}) == 1:
        err(where, "tất cả đáp án đúng cùng một vị trí, hãy rải đều")


def check_lesson(path: Path):
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except Exception as e:  # noqa: BLE001
        return err(str(path), f"JSON lỗi: {e}")
    date = path.parent.name
    if data.get("date") != date:
        err(str(path), f"'date' phải là {date}")
    if path.parent.parent.name != date[:7]:
        err(str(path), f"phải nằm trong folder data/lessons/{date[:7]}/")
    for lg, L in (data.get("lessons") or {}).items():
        w = f"{date}/{lg}"
        if lg not in ("en", "ja"):
            err(w, "ngôn ngữ phải là en hoặc ja")
        need(L, ["theme", "drill", "listening", "reading", "speaking", "writing", "bilingual", "vocab"], w)
        d = L.get("drill", {})
        if len(d.get("items", [])) < 5:
            err(w + "/drill", "cần ≥ 5 câu")
        for i, q in enumerate(d.get("items", [])):
            check_q(q, f"{w}/drill[{i}]", False)
        check_answers_spread(d.get("items", []), w + "/drill")
        li = L.get("listening", {})
        need(li, ["script", "script_tr", "dictation", "questions"], w + "/listening")
        for i, q in enumerate(li.get("questions", [])):
            check_q(q, f"{w}/listening[{i}]", True)
        for s in li.get("dictation", []):
            if s.rstrip(".。!?！？") not in li.get("script", ""):
                err(w + "/listening", f"câu chính tả không có nguyên văn trong script: {s[:40]}…")
        rd = L.get("reading", {})
        if not rd.get("passages"):
            err(w + "/reading", "thiếu 'passages'")
        for i, p in enumerate(rd.get("passages", [])):
            need(p, ["title", "text", "text_tr"], f"{w}/reading/passages[{i}]")
        for i, q in enumerate(rd.get("questions", [])):
            check_q(q, f"{w}/reading[{i}]", True)
        allq = li.get("questions", []) + rd.get("questions", [])
        check_answers_spread(allq, w + "/listening+reading")
        sp = L.get("speaking", {})
        need(sp, ["shadow", "prompt", "template", "rubric"], w + "/speaking")
        for i, s in enumerate(sp.get("shadow", [])):
            if not (isinstance(s, dict) and s.get("t") and s.get("tr")):
                err(f"{w}/speaking/shadow[{i}]", "cần dạng {t, tr}")
        wr = L.get("writing", {})
        need(wr, ["prompt", "min", "max", "unit", "checklist"], w + "/writing")
        if wr.get("unit") not in ("words", "chars"):
            err(w + "/writing", "unit phải là 'words' hoặc 'chars'")
        for i, x in enumerate(L.get("bilingual", {}).get("items", [])):
            need(x, ["src", "ref"], f"{w}/bilingual[{i}]")
        for i, v in enumerate(L.get("vocab", [])):
            need(v, ["en", "ipa", "ja", "ja_read", "vi", "ex_en", "ex_ja"], f"{w}/vocab[{i}]")


def check_test(path: Path):
    try:
        t = json.loads(path.read_text(encoding="utf-8"))
    except Exception as e:  # noqa: BLE001
        return err(str(path), f"JSON lỗi: {e}")
    need(t, ["id", "lang", "title", "minutes", "sections"], str(path))
    items = [q for s in t.get("sections", []) for q in s.get("items", [])]
    for i, q in enumerate(items):
        check_q(q, f"{path.parent.name}/{path.stem}[{i}]", False)
        need(q, ["skill", "level"], f"{path.parent.name}/{path.stem}[{i}]")
    check_answers_spread(items, path.stem)


PLAN_LANG_KEYS = ["focus", "grammar", "vocab", "listen", "read", "speak", "write"]


def check_plan(path: Path):
    where = f"plans/{path.name}"
    try:
        p = json.loads(path.read_text(encoding="utf-8"))
    except Exception as e:  # noqa: BLE001
        return err(where, f"JSON lỗi: {e}")
    need(p, ["week_start", "goals", "days"], where)
    try:
        start = dt.date.fromisoformat(p.get("week_start", ""))
    except ValueError:
        return err(where, "week_start phải là YYYY-MM-DD")
    if start.weekday() != 0:
        err(where, "week_start phải là thứ Hai")
    if path.stem != p.get("week_start"):
        err(where, "tên file phải là <week_start>.json")
    days = p.get("days", [])
    if len(days) != 7:
        err(where, f"cần 7 ngày, đang có {len(days)}")
    seen = {"en": {}, "ja": {}}
    for i, d in enumerate(days):
        w = f"{where} days[{i}]"
        need(d, ["date", "theme", "scenario", "en", "ja"], w)
        if d.get("date") != str(start + dt.timedelta(days=i)):
            err(w, f"date phải là {start + dt.timedelta(days=i)}")
        for lg in ("en", "ja"):
            x = d.get(lg) or {}
            need(x, PLAN_LANG_KEYS, f"{w}.{lg}")
            if not isinstance(x.get("grammar", []), list):
                err(f"{w}.{lg}", "grammar phải là mảng")
            for g in x.get("grammar", []) if i < 6 else []:   # Chủ nhật ôn lại nên được trùng
                if g in seen[lg]:
                    err(f"{w}.{lg}", f"điểm ngữ pháp '{g}' trùng ngày {seen[lg][g]}")
                seen[lg][g] = d.get("date")


def main():
    only = sys.argv[1] if len(sys.argv) > 1 else None
    plans = sorted((ROOT / "data" / "plans").glob("*.json"))
    if only == "plans":
        for p in plans:
            check_plan(p)
        if errors:
            print("✖ Có lỗi:"); [print("  -", e) for e in errors]; sys.exit(1)
        return print(f"✔ OK ({len(plans)} kế hoạch tuần)")
    lessons = sorted((ROOT / "data" / "lessons").glob("*/*/lesson.json"))
    if only:
        lessons = [p for p in lessons if p.parent.name == only]
        if not lessons:
            err(only, "không tìm thấy lesson.json")
    for p in lessons:
        check_lesson(p)
    if not only:
        for p in sorted((ROOT / "data" / "tests").glob("*/test-*.json")):
            check_test(p)
        for p in plans:
            check_plan(p)
    if errors:
        print("✖ Có lỗi:")
        for e in errors:
            print("  -", e)
        sys.exit(1)
    print(f"✔ OK ({len(lessons)} bài)")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
