# Hanly · Luyện từ vựng HSK 3.0

Web học từ vựng tiếng Trung HSK 1–5 (4.545 từ, theo chuẩn HSK 3.0), giải nghĩa tiếng Việt.
Đây là trang tĩnh: không cần máy chủ, không cần cài đặt. Mở `index.html` bằng trình duyệt là dùng được.

## Tính năng

- **Buổi học hằng ngày**: mỗi buổi 10/20/30 từ. Ưu tiên các từ đến hạn ôn, sau đó thêm từ mới.
- **Lặp lại ngắt quãng (Leitner)**: trả lời đúng thì từ được hẹn ôn lại sau 1 → 3 → 7 → 14 → 30 ngày. Trả lời sai thì phải ôn lại từ đầu.
  Một từ được tính là *đã thuộc* khi khoảng cách giữa hai lần ôn đạt từ 14 ngày trở lên.
- **3 kiểu luyện tập**: Flashcard (lật thẻ, tự chấm), Trắc nghiệm 4 đáp án, Gõ đáp án (chữ Hán, pinyin có hoặc không dấu, hoặc nghĩa tiếng Việt).
- **Hai chiều hỏi**: Trung → Việt và Việt → Trung.
- **Giới thiệu từ mới** trước khi kiểm tra, ở kiểu Trắc nghiệm và Gõ đáp án.
- **Phát âm** bằng giọng đọc tiếng Trung có sẵn trong trình duyệt (Web Speech API).
- **Danh sách từ vựng**: tìm theo chữ Hán, pinyin hoặc nghĩa, và lọc theo trạng thái học.
- **Thống kê**, **Từ hay sai**, **Sao lưu / khôi phục** tiến độ bằng file JSON.
- Dùng tốt bằng bàn phím: `Space` để lật thẻ, `1`/`2` để tự chấm, `1`–`4` để chọn đáp án, `Enter` để sang câu tiếp.

## Cấu trúc

| File | Nội dung |
| --- | --- |
| `index.html` | Giao diện |
| `styles.css` | Giao diện (CSS) |
| `app.js` | Logic: lịch ôn, buổi học, chấm đáp án, phát âm, sao lưu |
| `assets/vocabulary.js` | Dữ liệu từ vựng, tạo từ các sheet `Data_HSK1`–`Data_HSK5` trong file Excel |
| `Từ vựng HSK 3.0.xlsx` | Dữ liệu gốc |

Tiến độ học được lưu trong `localStorage` của trình duyệt, với khóa `hanly-hsk3-v2`.
Tiến độ của bản cũ (`hanly-hsk3-v1`) được tự động chuyển sang định dạng mới.

## Phát âm

Nếu nút loa không phát ra tiếng, thiết bị có thể chưa có giọng đọc tiếng Trung:

- **macOS**: System Settings → Accessibility → Spoken Content → System Voice → Manage Voices → Chinese (China).
- **Windows**: Settings → Time & Language → Speech → Add voices → Chinese (Simplified, China).
- **Android/iOS**: thường đã có sẵn.
