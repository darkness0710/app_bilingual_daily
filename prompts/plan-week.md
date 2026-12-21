# Prompt: lập kế hoạch tuần

> Cách dùng: trong VS Code, nói với Claude Code **"lên kế hoạch tuần"** (hoặc "lên kế hoạch tuần sau", "lên kế hoạch tuần 2026-12-28").
> Gõ `/plan-week` cũng chạy đúng file này. Nên làm vào Chủ nhật hoặc sáng thứ Hai.

Bạn (Claude) hãy lập kế hoạch học 7 ngày (thứ Hai → Chủ nhật) cho cả tiếng Anh và tiếng Nhật.
Kế hoạch **không phải bài học**: chỉ là dàn ý để mỗi ngày `prompts/create-lesson.md` tạo bài bám theo, cho cả tuần có mạch và không lặp.

## 1. Xác định tuần
- Mặc định là tuần chứa hôm nay (giờ máy, `date +%F`). "tuần sau" là tuần kế tiếp.
- `week_start` luôn là **thứ Hai** của tuần đó. File ghi ở `data/plans/<week_start>.json`.
- Nếu file đã có: chỉ sửa những ngày chưa có bài, trừ khi người dùng nói `ghi đè`.

## 2. Đọc trước khi viết
- `data/curriculum.json` → `week`: chủ đề chung (`theme`) và trọng tâm `en` / `ja` của từng thứ. Đây là khung; kế hoạch cụ thể hoá nó.
- `data/plans/*.json` của 2–4 tuần trước (nếu có): **không lặp lại** điểm ngữ pháp, nhóm từ vựng, tình huống.
- `data/lessons/**/lesson.json` của tuần này và 2 tuần trước: ngày nào **đã có bài** thì ghi lại đúng nội dung bài đó vào kế hoạch (đọc drill/vocab/reading/writing), không bịa.
- `data/error-notebook.md`: lỗi lặp lại → rải vào các ngày (mục `review` của ngày) và dồn vào Chủ nhật.
- `data/progress.json` → `scores`: phần nào < 60% thì tuần này cho thêm luyện; phần nào > 90% thì tăng độ khó.
- `data/cards.json`: không chọn lại từ đã có trong kho thẻ.

## 3. Yêu cầu nội dung
Người học: lập trình viên người Việt, TOEIC 700+ / JLPT N2+, mục tiêu TOEIC 900 + SW, JLPT N1 + tiếng Nhật thương mại. Mỗi ngày học cả EN và JA (song song 30'+30', hoặc một ngôn ngữ 60').

- **Mạch tuần**: một dự án / bối cảnh xuyên suốt cả tuần (ví dụ cùng một sản phẩm, cùng các nhân vật), mỗi ngày một tình huống trong đó. Ghi vào `story`.
- **Mỗi ngày (T2–T7)**, cho từng ngôn ngữ:
  - `focus`: trọng tâm ngày (lấy từ curriculum, cụ thể hoá).
  - `grammar`: **3–4 điểm ngữ pháp**, ghi đúng tên mẫu (EN: "inversion: Should you…", "subjunctive: suggest that + V"; JA: "〜を余儀なくされる"). **Không trùng nhau trong T2–T7** (kiểm tra tự động sẽ báo).
  - `vocab`: nhóm từ vựng (6–8 từ dự kiến, cách nhau bằng dấu phẩy).
  - `listen`, `read`, `speak`, `write`: một dòng mô tả dạng bài (ai nói / loại văn bản / đề nói / đề viết + độ dài).
- **EN** bám dạng TOEIC (Part 3/4/5/6/7, SW). **JA** bám JLPT N1 + ビジネス日本語 (敬語, メール, 報連相, 論説文). Hai ngôn ngữ cùng tình huống nhưng điểm học khác nhau, không dịch của nhau.
- **Nghe**: TTS chỉ một giọng → luôn là một người nói (thông báo, voicemail, phát biểu, tóm tắt cuộc họp).
- **Chủ nhật**: ôn tập. `grammar` = những điểm khó nhất trong tuần (được trùng), `write` dài (EN 250–300 từ, JA 500–600字), đọc nhiều đoạn (EN Part 7) / 論説文 (JA).
- `goals`: 3–4 mục tiêu đo được của tuần (ví dụ "Part 5 ≥ 80%", "viết email xin lỗi đúng 4 phần").

## 4. Định dạng
```json
{
  "week_start": "2026-12-21",
  "story": "Bối cảnh xuyên suốt tuần (1–2 câu)",
  "goals": ["…", "…", "…"],
  "days": [
    {
      "date": "2026-12-21",
      "theme": "Standup & báo cáo tiến độ",
      "scenario": "Tình huống cụ thể của ngày (1–2 câu)",
      "status": "done",                       // chỉ ghi khi ngày đó ĐÃ có lesson.json
      "en": { "focus": "…", "grammar": ["…"], "vocab": "…", "listen": "…", "read": "…", "speak": "…", "write": "…" },
      "ja": { "focus": "…", "grammar": ["…"], "vocab": "…", "listen": "…", "read": "…", "speak": "…", "write": "…" },
      "review": "Lỗi cũ cần ôn lại trong bài ngày này (có thể trống)"
    }
    // … đủ 7 ngày, liên tiếp từ thứ Hai
  ]
}
```

## 5. Ghi file và kiểm tra
1. Ghi `data/plans/<week_start>.json` (JSON thuần, không comment).
2. Chạy `python tools/check.py plans`. Có lỗi thì sửa đến khi ra `✔ OK`.
3. Báo lại ngắn: tuần, mạch truyện, bảng 7 ngày (chủ đề + 1–2 điểm chính mỗi ngôn ngữ). Nhắc: kế hoạch hiện ở tab **Tiến độ**; mỗi ngày chỉ cần nói "tạo bài hôm nay".
