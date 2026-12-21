# Cấu trúc file bài học

Mỗi ngày là một folder `data/lessons/<YYYY-MM>/<YYYY-MM-DD>/`, bài học nằm trong `lesson.json` (JSON thuần).
File mẫu đầy đủ: [data/lessons/2026-12/2026-12-21/lesson.json](../data/lessons/2026-12/2026-12-21/lesson.json).
App tự quét các folder nên không cần khai báo ngày ở đâu khác.

```
data/lessons/2026-12/2026-12-21/
├─ lesson.json
├─ material.md                    (khi dựng bài từ tài liệu)
└─ submissions/                   (app và bước chấm bài ghi vào)
   ├─ writing-en.md  speaking-en.md  bilingual-en.md  speaking-en.webm
   └─ feedback-writing-en.md  feedback-speaking-en.md
```

## Khung

```json
{ "date": "2026-12-21", "lessons": { "en": { … }, "ja": { … } } }
```
Một ngày có thể có `en`, `ja` hoặc cả hai.

## Một bài (`en` hoặc `ja`)

Các trường `*_tr` / `tr` là **bản dịch sang ngôn ngữ còn lại**. Bản dịch ẩn mặc định, bật bằng phím `T`.

| Trường | Ý nghĩa |
|---|---|
| `theme` | Chủ đề |
| `drill.title`, `drill.items[]` | Luyện đề: 6 câu `{q, o[4], a, skill, explain}` (không cần dịch) |
| `listening.script` / `script_tr` | Lời bài nghe (máy đọc) / bản dịch |
| `listening.dictation[3]` | 3 câu chép chính tả, **nguyên văn** từ script |
| `listening.questions[]` | 3 câu hỏi (Question) |
| `reading.passages[]` | 1–2 đoạn `{title, title_tr, text, text_tr}` (`\n` để xuống dòng) |
| `reading.questions[]` | 3–4 câu hỏi (Question) |
| `speaking.shadow[3]` | `{t, tr}`: câu shadowing + bản dịch |
| `speaking.prompt` / `template` / `rubric[5]` | Đề nói 60 giây / khung câu / tiêu chí tự chấm |
| `writing.prompt` / `min` / `max` / `unit` / `checklist[6]` | Đề viết; `unit` là `"words"` (EN) hoặc `"chars"` (JA) |
| `bilingual.dir` / `items[3]` | `"EN → JA"` hoặc `"JA → EN"`; `{src, ref}` |
| `vocab[]` | Thẻ song ngữ, tự vào kho thẻ khi mở bài lần đầu |

### Question (nghe / đọc)
```json
{ "q": "What caused the problem?", "q_tr": "問題の原因は何ですか。",
  "o": ["…","…","…","…"], "o_tr": ["…","…","…","…"],
  "a": 1, "explain": "Giải thích tiếng Việt, trích câu chứng cứ, chỉ ra bẫy." }
```

### Vocab
```json
{ "en": "mitigate", "ipa": "/ˈmɪtɪɡeɪt/",
  "ja": "軽減する", "ja_read": "けいげんする", "vi": "giảm thiểu",
  "ex_en": "We rolled back the release to mitigate the impact.",
  "ex_ja": "影響を軽減するため、リリースを切り戻しました。" }
```

## Đề kiểm tra
`data/tests/<id>/test-<lang>.json`, gồm `{id, lang, title, minutes, note, sections[]}`.
Mỗi section có `{name, instructions, passages?, items[]}`. Mỗi item là `{q, o[4], a, skill, level(1–3), explain}`.
Kết quả làm bài được app ghi vào `result-<lang>.json` (`attempts[]`).

## Kiểm tra sau khi sửa tay
```
python tools/check.py              # tất cả
python tools/check.py 2026-12-21   # một ngày
```
