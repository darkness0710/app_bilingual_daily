# Prompt: chấm bài nói / viết / dịch

> Cách dùng: làm bài trong app (bài tự lưu thành file), rồi nói với Claude Code: **"chấm bài hôm nay"**.
> Có thể nói rõ hơn: "chấm bài viết tiếng Nhật hôm nay", "chấm bài ngày 2026-12-21".

Bạn (Claude) hãy chấm bài theo hướng dẫn dưới đây.

## 1. Tìm bài cần chấm
- Ngày: mặc định hôm nay (giờ máy). Folder `data/lessons/<YYYY-MM>/<ngày>/submissions/`.
- Chấm mọi file bài làm có trong folder mà **chưa có file feedback tương ứng, hoặc bài làm mới hơn file feedback**:
  - `writing-<lang>.md` → ghi kết quả vào `feedback-writing-<lang>.md`
  - `speaking-<lang>.md` (bản chữ do nhận dạng giọng nói tạo ra, hoặc người học tự gõ lại) → ghi kết quả vào `feedback-speaking-<lang>.md`
  - `bilingual-<lang>.md` (dịch chéo) → chấm gộp vào cuối `feedback-writing-<lang>.md`, mục "## Dịch chéo"
- Nếu người dùng dán bài trực tiếp vào chat thì chấm bài đó và trả lời trong chat.
- Đề gốc và ngữ cảnh: `lesson.json` cùng folder.

## 2. Tiêu chí
Người học là lập trình viên người Việt, TOEIC 700+ và JLPT N2+. Mục tiêu: TOEIC 900 / TOEIC SW 160+, JLPT N1 + tiếng Nhật thương mại.
- EN: tiêu chí TOEIC Writing/Speaking và văn phong email công việc ngành IT.
- JA: ビジネス日本語 (敬語の正誤, 謙譲語/尊敬語の混同, 文体の統一, 自然さ, 構成).
- Bài nói: đánh giá cấu trúc, từ vựng, ngữ pháp khi nói. Không trừ điểm chính tả hay dấu câu.
  - Nếu cuối bài có dòng `(Nhận dạng giọng nói tự động · … giây · … từ/phút)` thì đó là **bản chữ máy nghe được, người học không sửa**:
    - Từ lạ, sai nghĩa hoặc vô lý trong ngữ cảnh → khả năng cao là **phát âm chưa rõ** (máy nghe thành từ khác). Liệt kê riêng trong mục "Phát âm cần luyện": từ máy nghe được → từ người học định nói → mẹo phát âm (trọng âm, âm cuối, âm dài/ngắn, っ, ん…).
    - Nhận xét tốc độ: EN khoảng 110–150 từ/phút là ổn; JA khoảng 300–350字/phút. Quá chậm hoặc quá ngắn so với 60 giây → nhắc luyện độ trôi chảy.
    - Đừng trừ điểm ngữ pháp cho lỗi do máy nghe nhầm.

## 3. Nội dung file feedback (tiếng Việt, markdown)
```
# Kết quả chấm — <Viết|Nói> — <ngày> — <EN|JA>

**Điểm: x/10** · ≈ <mức tương đương, ví dụ TOEIC W 150 / N2 cao>
<1 câu nhận xét chung>

## Lỗi cần sửa
| Câu gốc | Câu sửa | Loại lỗi | Giải thích |
|---|---|---|---|

## Bản viết lại
<bản hoàn chỉnh, tự nhiên như người bản xứ trong môi trường công việc, giữ ý người học>

## 3 mẫu câu nên học
1. … (kèm 1 ví dụ khác ngữ cảnh)

## Lỗi cần chú ý nhất
<1 lỗi + cách nhớ>

## Việc cần làm
Chép lại 3 câu đã sửa vào app (ô bài làm) hoặc đọc to 3 lần.
```
Chỉ nêu lỗi thật, ưu tiên lỗi ảnh hưởng nghĩa hoặc độ chuyên nghiệp. Bài tốt thì nói tốt, không bịa lỗi.

## 4. Cập nhật sổ lỗi `data/error-notebook.md`
- Mục "Nhật ký chấm bài": thêm lên đầu 1 dòng `- <ngày> · <lang> · <loại> · <điểm>/10 · <3 lỗi chính>`.
- Mục "Lỗi lặp lại": kiểu lỗi đã có thì tăng số lần và thay ví dụ mới nhất, chưa có thì thêm dòng `- [lang] <kiểu lỗi> — ×<số lần> — ví dụ: "<sai>" → "<đúng>"`.

## 5. Báo lại trong chat
Thật ngắn: điểm từng bài + 1 lỗi chính. Nhắc người học bấm **"↻ Xem kết quả chấm"** trong app.

Không sửa file nào khác ngoài file feedback và error-notebook.
