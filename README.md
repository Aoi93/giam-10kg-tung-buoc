# Giảm 10 kg từng bước

Trang web tĩnh gồm 8 cấp độ bài tập, mở khoá dần. Dữ liệu lưu trong `localStorage` của trình duyệt, không gửi đi đâu.

## Quy tắc mở khoá
Cấp tiếp theo mở khi đáp ứng cả hai điều kiện:
1. Đã ghi nhận đủ 8 buổi ở cấp hiện tại.
2. Đã qua 14 ngày kể từ khi cấp hiện tại được mở.

Chỉnh `need` và `days` trong `stages.js` để thay đổi nhịp độ.

Lưu ý: đây là gợi ý chung, không thay thế tư vấn y tế.

## Dữ liệu thực phẩm
Ba nguồn, tất cả tạo bằng script trong `tools/`:

| Nguồn | Tệp | Script | Giấy phép |
|---|---|---|---|
| [USDA FoodData Central](https://fdc.nal.usda.gov/) (SR Legacy): thực phẩm thô và đã nấu, tính trên 100 g | `data/foods.json` | `tools/build_foods.py` | CC0 |
| Món Việt tính từ nguyên liệu USDA (công thức trong `tools/recipes.py`) | `data/foods.json` | `tools/build_foods.py` | CC0 (nguyên liệu), khối lượng là giả định |
| [Open Food Facts](https://world.openfoodfacts.org/): sản phẩm đóng gói bán tại Việt Nam | `data/off-vn.json` | `tools/fetch_off.py` | ODbL 1.0 |

Ghi chú:
- Công thức món Việt cộng calo từ nguyên liệu theo khẩu phần giả định (xem danh sách nguyên liệu khi chọn món). Sai số khoảng ±20%.
- `data/off-vn.json` là bản chụp một phần (khoảng 260 sản phẩm có đủ số liệu dinh dưỡng). Lần crawl bị Open Food Facts giới hạn truy cập nên dừng sớm. Chạy lại `python3 tools/fetch_off.py` sau một thời gian để lấy thêm, và đừng chạy dồn dập. Dữ liệu này do cộng đồng đóng góp, cần đối chiếu nhãn sản phẩm.
- Bảng thành phần thực phẩm Việt Nam của Viện Dinh dưỡng Quốc gia có bản quyền, nên không sao chép vào repo. Bảng ASEAN FCD (ASEANFOODS, Mahidol) cũng có bản quyền riêng và không đặc trưng cho món Việt.
- Script ưu tiên `urllib`, nếu Python thiếu chứng chỉ SSL thì dùng `curl` của hệ thống (vẫn kiểm tra chứng chỉ).

## Đồng bộ dữ liệu qua GitHub Gist
`sync.js` lưu toàn bộ dữ liệu (khoá `giam10kg.*` trong localStorage) vào một Gist riêng tư của người dùng.
- Cần token loại classic với đúng một quyền `gist`. Token có quyền thừa bị từ chối. Token chỉ nằm trong trình duyệt, không đưa vào bản sao lưu hay Gist.
- Chỉ máy này đổi thì đẩy lên, chỉ Gist đổi thì kéo về, cả hai cùng đổi thì hỏi người dùng chọn. Mốc so sánh chỉ dùng đồng hồ của từng máy, không so giờ giữa các máy.
- Trước khi kéo dữ liệu về, bản cũ của máy được giữ ở khoá `giam10kg.localbak`. Gist cũng giữ lịch sử phiên bản.
