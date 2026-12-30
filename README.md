# Giảm 10 kg từng bước

Trang web tĩnh gồm 8 cấp độ bài tập, mở khoá dần. Dữ liệu lưu trong `localStorage` của trình duyệt, không gửi đi đâu.

## Quy tắc mở khoá
Cấp tiếp theo mở khi đáp ứng cả hai điều kiện:
1. Đã ghi nhận đủ 8 buổi ở cấp hiện tại.
2. Đã qua 14 ngày kể từ khi cấp hiện tại được mở.

Chỉnh `need` và `days` trong `stages.js` để thay đổi nhịp độ.

Lưu ý: đây là gợi ý chung, không thay thế tư vấn y tế.

## Dữ liệu thực phẩm
`data/foods.json` được tạo bằng `python3 tools/build_foods.py` từ bộ dữ liệu công khai
[USDA FoodData Central](https://fdc.nal.usda.gov/) (SR Legacy, giấy phép CC0). Script tự tải tệp
zip chính thức của USDA, ghép từng thực phẩm với tên tiếng Việt và khẩu phần quen thuộc.
Các món Việt (phở, bún, cơm tấm...) là số ước tính tham khảo, ghi nhãn "ước tính" trong trang.
Để thêm món, sửa danh sách `SPEC` hoặc `EST` trong script rồi chạy lại.
