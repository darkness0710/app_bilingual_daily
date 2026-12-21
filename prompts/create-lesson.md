# Prompt: tạo bài học

> Cách dùng: trong VS Code, nói với Claude Code: **"đọc file prompts/create-lesson.md tạo bài học hôm nay"**.
> Có thể nói thêm yêu cầu, ví dụ "…tạo bài tiếng Nhật ngày mai, chủ đề họp với khách, khó hơn".
> Gõ `/create-lesson` hoặc bấm đúp `create-lesson.bat` cũng chạy đúng file này.

Bạn (Claude) hãy tạo bài học hằng ngày cho app theo hướng dẫn dưới đây.

## 1. Hiểu yêu cầu
Lấy thông tin từ câu người dùng nói. Thiếu phần nào thì dùng mặc định:
1. **Ngày**: "hôm nay", "ngày mai" hoặc `YYYY-MM-DD`. Mặc định là hôm nay, lấy theo giờ máy (chạy `date +%F` nếu cần).
2. **Ngôn ngữ**: `en` | `ja` | `both`. **Mặc định là `both`**: mỗi ngày tạo cả EN và JA, cùng một tình huống hoặc chủ đề, để người học tự chọn (60 phút một ngôn ngữ, hoặc 30 phút mỗi ngôn ngữ). Chỉ tạo một ngôn ngữ khi người dùng nói rõ ("tạo bài tiếng Nhật…").
   - `week` trong **`data/curriculum.json`** là nguồn duy nhất của lịch học. Mỗi ngày có `theme` (chủ đề chung cho cả hai bài), `en` (trọng tâm bài tiếng Anh) và `ja` (trọng tâm bài tiếng Nhật). Hai bài dùng cùng tình huống, nhưng ngữ pháp, từ vựng và bài đọc phải viết riêng theo chuẩn của từng ngôn ngữ (TOEIC / JLPT) và theo đúng trọng tâm của ngôn ngữ đó, không dịch máy móc từ bài kia.
3. **Yêu cầu thêm**: ưu tiên hơn mặc định.
   - `chủ đề: …` → thay theme.
   - `khó hơn` / `dễ hơn` / `mức N1` / `TOEIC 900` → chỉnh độ khó.
   - `dùng tài liệu: <file>` → đọc file đó, lưu một bản vào folder của ngày (`material.md`), rồi dựng bài từ nội dung của nó. Được rút gọn hoặc viết lại.
   - `ghi đè` → được ghi đè ngôn ngữ đã có của ngày đó.
   - `tập trung: <kỹ năng/lỗi>` → cài nhiều câu luyện cho điểm đó.

Nếu `lesson.json` của ngày đã có thì chỉ thêm ngôn ngữ còn thiếu (giữ nguyên phần đã có), trừ khi người dùng nói `ghi đè`.

## 2. Vị trí file
```
data/lessons/<YYYY-MM>/<YYYY-MM-DD>/lesson.json     ← bài học (JSON thuần)
data/lessons/<YYYY-MM>/<YYYY-MM-DD>/material.md     ← chỉ khi dùng tài liệu
```
Không cần cập nhật danh sách ngày nào cả: app tự quét các folder.

## 3. Đọc trước khi viết
- `data/lessons/2026-12/2026-12-21/lesson.json`: **mẫu định dạng chuẩn**. Mô tả từng trường ở `docs/lesson-format.md`.
- **`data/plans/<thứ Hai của tuần>.json`** (nếu có): kế hoạch tuần. **Ưu tiên hơn curriculum**: bài của ngày phải dùng đúng `scenario`, `grammar` (mỗi điểm ít nhất 1 câu drill), `vocab`, dạng `listen`/`read`/`speak`/`write` và ôn `review` ghi cho ngày đó. Giữ mạch `story` của tuần (cùng dự án, cùng nhân vật). Sau khi tạo bài, thêm `"status": "done"` cho ngày đó trong file kế hoạch.
  Nếu chưa có kế hoạch: tạo bài bình thường theo curriculum, và nhắc người dùng một câu "nói `lên kế hoạch tuần` để các bài trong tuần có mạch và không lặp".
- `data/curriculum.json`: `theme`, `en`, `ja` của ngày.
- `data/error-notebook.md`: đưa 1–2 lỗi hay lặp lại vào bài (drill, dịch chéo, shadowing, checklist).
- 3–5 `lesson.json` gần nhất: không lặp kịch bản, từ vựng hay câu drill.
- `data/progress.json` (nếu có), mục `scores`: phần nào tỉ lệ đúng < 60% thì tăng luyện phần đó; phần nào > 90% liên tục thì tăng độ khó.

## 4. Yêu cầu nội dung
Người học là lập trình viên người Việt, TOEIC 700+ và JLPT N2+. Mục tiêu: TOEIC 900 + TOEIC SW, JLPT N1 + tiếng Nhật thương mại.
Mỗi phần nên có khoảng 1/3 câu khó thật sự: người ở trình độ hiện tại phải nghĩ mới làm được.

- **Bối cảnh**: IT/công việc thật, cụ thể, có tên người, số liệu, ngày giờ. Nội dung tự viết, không chép đề thi thật.
- **drill**: 6 câu, mỗi câu dạng `{q, o[4], a, skill, explain}`.
  - EN: TOEIC Part 5, dùng "-------" cho chỗ trống. Trộn từ loại, thì/bị động, giới từ/liên từ, mệnh đề quan hệ, collocation, từ vựng 800–900+. `skill` = "grammar" | "vocab".
  - JA: 4 câu 文法 N1 (mẫu ngữ pháp N1, dùng "（　）" cho chỗ trống) + 2 câu 語彙 (漢字読み hoặc 文脈規定, từ cần hỏi đặt trong 「」). `skill` = "文法" | "語彙".
  - Câu drill liên quan đến theme nhưng **phải kiểm tra được đúng một điểm ngữ pháp hoặc từ vựng**.
- **listening.script**: 130–180 từ EN, hoặc 300–450字 JA. Một người nói (vì TTS một giọng): thông báo, voicemail, phát biểu trong họp. 3 câu hỏi: 1 ý chính, 1 chi tiết số/ngày, 1 suy luận hoặc "việc tiếp theo".
- **dictation**: 3 câu chép **nguyên văn** từ script (kiểm tra tự động sẽ báo lỗi nếu không khớp).
- **reading.passages**: 1 đoạn 230–300 từ EN, hoặc 600–900字 JA.
  - Ngày có trọng tâm `en` chứa "Part 7 hai đoạn" hoặc "Part 7 nhiều đoạn": 2 đoạn liên kết (ví dụ email + bảng/lịch), tổng 300–380 từ, có ≥ 1 câu hỏi phải ghép thông tin 2 đoạn.
  - Ngày có trọng tâm `ja` chứa "論説文": đoạn là 論説文 thể である về chủ đề trừu tượng vừa phải, có câu hỏi 筆者の主張.
  - 3–4 câu hỏi, có 1 câu nghĩa từ trong ngữ cảnh và 1 câu NOT hoặc suy luận.
- **Đáp án**: rải vị trí đúng (0–3). Mỗi câu có `explain` bằng tiếng Việt, trích câu chứng cứ và chỉ ra bẫy.
- **speaking**: 3 câu shadow `{t, tr}`, đề nói 60 giây dùng công việc THẬT của người học, template khung câu, 5 tiêu chí rubric.
- **writing**: đề + `min`/`max` + `unit` (EN `"words"` 120–150, JA `"chars"` 250–350; Chủ nhật dài hơn theo curriculum) + 6 mục checklist.
- **bilingual**: 3 câu lấy từ bài. Bài EN thì `dir:"EN → JA"`, bài JA thì `dir:"JA → EN"`. `ref` phải tự nhiên, không dịch máy từng chữ.
- **vocab**: 6–8 mục, luôn ở dạng thẻ song ngữ `{ en, ipa, ja, ja_read, vi, ex_en, ex_ja }`:
  - `en` và `ja` là cách nói tương đương mà người đi làm thực sự dùng. Ví dụ: "mitigate" → 軽減する.
  - `ipa` là phiên âm IPA giọng Mỹ. `ja_read` là cách đọc bằng kana.
  - `ex_en` và `ex_ja` là cùng một câu ví dụ ở hai ngôn ngữ, lấy bối cảnh từ bài.
  - Không trùng từ đã có trong `data/cards.json`.

## 5. Đồng bộ song ngữ (bắt buộc)
Mọi đoạn văn của ngôn ngữ chính có bản dịch sang ngôn ngữ còn lại:
`script_tr`, `passages[].title_tr`, `passages[].text_tr`, `q_tr`, `o_tr` (đủ 4, đúng thứ tự), `shadow[].tr`.
Riêng drill không cần dịch. Bản dịch theo văn phong công việc tự nhiên (EN→JA dùng です・ます/敬語 phù hợp).

## 6. Ghi file và kiểm tra
1. Ghi `data/lessons/<YYYY-MM>/<ngày>/lesson.json`, khung là `{ "date": "<ngày>", "lessons": { "en": {...}, "ja": {...} } }`.
2. Chạy `python tools/check.py <ngày>`. Có lỗi thì sửa rồi chạy lại đến khi ra `✔ OK`.
3. Báo lại cho người dùng thật ngắn: ngày, ngôn ngữ, chủ đề, số từ mới. Nhắc bấm F5 trên trang học.
