# Bilingual Daily: học Anh–Nhật 30–60 phút mỗi ngày

App cá nhân chạy trên máy, luyện **Nghe, Nói, Đọc, Viết, luyện đề** và **dịch chéo EN ⇄ JA**.
Mục tiêu: TOEIC 700+ lên 900 (thêm TOEIC SW), JLPT N2 lên N1 và tiếng Nhật thương mại, với nội dung xoay quanh công việc IT.
Bài học và chấm bài dùng Claude Code trong VS Code, **không cần API key**.

## Mỗi ngày

| | Việc | Cách làm |
|---|---|---|
| 1 | **Tạo bài** (1–3 phút) | Trong VS Code nói với Claude Code: **`tạo bài hôm nay`** |
| 2 | **Học** (30 hoặc 60 phút) | Bấm đúp **`hoc.bat`** → làm lần lượt các phần ở cột trái |
| 3 | **Chấm bài** | Nói với Claude Code: **`chấm bài hôm nay`** → trong app bấm **↻ Xem kết quả chấm** |

Ở bước 1, câu đầy đủ là `đọc file prompts/tao-bai.md tạo bài học hôm nay`. Dự án đã có `CLAUDE.md` nên nói gọn cũng được.
Có thể thêm yêu cầu, ví dụ: *"tạo bài tiếng Nhật ngày mai, chủ đề họp với khách, khó hơn"*. Xem thêm [docs/huong-dan-prompt.md](docs/huong-dan-prompt.md).

**Ngày 0:** vào tab **Kiểm tra** làm đề đầu vào (EN 20 phút, JA 25 phút) để biết điểm xuất phát.
**Ngày 30:** nói `tạo đề kiểm tra sau 30 ngày`, làm đề mới rồi so sánh ở tab Kiểm tra.

## Các phần học

| Phần | 60′ | 30′ | Nội dung |
|---|---|---|---|
| Ôn từ | 5 | 5 | Thẻ song ngữ EN·JA·VI, có phiên âm IPA / kana và nút nghe |
| Luyện đề | 10 | 5 | 6 câu TOEIC Part 5 hoặc 文法・語彙 N1 |
| Nghe | 10 | ngày chẵn | Nghe → câu hỏi → chép chính tả → nghe lại có script |
| Đọc | 10 | ngày lẻ | Email/báo cáo/spec; có ngày đọc 2 đoạn liên kết hoặc 論説文 |
| Nói | 10 | ngày lẻ | Shadowing → nói 60 giây có ghi âm → gõ lại ý đã nói |
| Viết | 10 | ngày chẵn | Email/báo cáo → AI chấm |
| Dịch chéo | 5 | — | 3 câu EN → JA hoặc JA → EN |

Chọn chế độ **30 phút / 60 phút** ở cột trái. Hoàn thành từ 3 phần trở lên trong ngày thì giữ được streak.
**Mỗi tuần:** nói `lên kế hoạch tuần` (hoặc `/ke-hoach`) để có dàn ý 7 ngày trong `data/plans/`, xem ở tab **Tiến độ**. Mỗi ngày nói `tạo bài hôm nay`.

**Mỗi ngày học cả hai:** mặc định chế độ **Song song 30'+30'**: học EN 30 phút rồi JA 30 phút (Ctrl+` để đổi). Hai ngôn ngữ chia kỹ năng ngược nhau (Đọc+Nói / Nghe+Viết) và đổi mỗi ngày, nên ngày nào cũng đủ 4 kỹ năng. Ngày nào bận, chọn **1 ngôn ngữ 60'**. Lịch tuần (`week` trong `data/curriculum.json`): mỗi ngày một chủ đề chung, trọng tâm riêng cho EN và JA.

> Ngoài app, nên nghe thêm 20 phút mỗi ngày (podcast tech tiếng Anh, NHK hoặc YouTube tiếng Nhật). App không thay được lượng nghe này.

## Phím tắt

| Phím | Tác dụng |
|---|---|
| `Ctrl` + `` ` `` | Đổi EN ⇄ JA (dùng được cả khi đang gõ) |
| `T` | Bật hoặc tắt bản dịch song ngữ |
| `[` / `]` | Phần trước / phần sau |
| `Space`, rồi `1`–`4` | Lật thẻ, rồi chấm: Lại / Khó / Được / Dễ |

Mở thẳng một phần hoặc một tab qua địa chỉ: `http://localhost:8765/app/#write`, `#test`, `#progress`…

## Cấu trúc thư mục

```
english_and_japanse/
├─ hoc.bat                 ← bấm đúp: mở app (chạy server.py)
├─ tao-bai.bat             ← tạo bài không cần mở VS Code (cần Claude Code CLI)
├─ server.py               server local, chỉ dùng thư viện chuẩn của Python
├─ CLAUDE.md               hướng dẫn chung cho Claude Code
├─ prompts/                hướng dẫn cho AI: tạo bài, chấm bài, tạo đề kiểm tra
├─ app/                    giao diện (HTML/CSS + ES modules, không cần build)
│  └─ js/  main · state · api · steps · srs · test · progress · util
├─ data/
│  ├─ curriculum.json      lịch tuần, các phần học, chế độ 30/60, lộ trình
│  ├─ lessons/2026-12/2026-12-21/
│  │  ├─ lesson.json       bài học của ngày
│  │  └─ submissions/      bài làm (.md), ghi âm (.webm), kết quả chấm (feedback-*.md)
│  ├─ tests/<id>/          đề kiểm tra (test-en/ja.json) + kết quả (result-*.json)
│  ├─ progress.json        tiến độ, điểm từng phần (app tự ghi)
│  ├─ cards.json           thẻ từ (app tự ghi)
│  ├─ seed-cards.json      bộ thẻ ban đầu
│  ├─ error-notebook.md    sổ lỗi (ghi khi chấm bài)
│  └─ materials/           tài liệu riêng muốn dựng thành bài (tùy chọn)
├─ tools/check.py          kiểm tra định dạng bài học / đề
└─ docs/                   hướng dẫn chi tiết
```

**Toàn bộ dữ liệu nằm trong `data/`.** Muốn backup thì chỉ cần copy thư mục này.

## Yêu cầu
- Python 3 (đã có trên máy).
- Trình duyệt Chrome hoặc Edge. Muốn nghe giọng tiếng Nhật thì cài thêm giọng đọc: Windows Settings → Time & language → Speech → Add voices → Japanese.
- Claude Code trong VS Code, để tạo bài và chấm bài.

## Tài liệu
- [docs/huong-dan-prompt.md](docs/huong-dan-prompt.md): cách nói với AI để tạo bài theo ý, dùng tài liệu riêng, chấm bài, tạo đề kiểm tra.
- [docs/cau-truc-bai-hoc.md](docs/cau-truc-bai-hoc.md): định dạng `lesson.json`, dùng khi muốn tự sửa bài.
