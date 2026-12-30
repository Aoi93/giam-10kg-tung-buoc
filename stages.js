// Mỗi cấp độ: cần tập ít nhất `need` buổi VÀ đã trôi qua `days` ngày kể từ khi mở khoá cấp đó.
const STAGES = [
 {id:1,name:"Khởi động nhẹ",focus:"Làm quen vận động, bảo vệ khớp",duration:"20–30 phút",need:8,days:14,
  items:["Đi bộ thong thả 20–30 phút","Xoay khớp cổ, vai, hông, gối: 1 phút","Squat ngồi xuống ghế: 2 hiệp × 8 lần","Chống đẩy vào tường: 2 hiệp × 8 lần","Plank quỳ gối: 2 hiệp × 15 giây","Giãn cơ 5 phút"]},
 {id:2,name:"Nền tảng",focus:"Đi bộ nhanh và sức mạnh cơ bản",duration:"30–40 phút",need:8,days:14,
  items:["Đi bộ nhanh 30–35 phút (nói được nhưng hơi hụt hơi)","Squat không ghế: 3 hiệp × 10 lần","Chống đẩy nghiêng (tay đặt trên bàn): 3 hiệp × 8 lần","Glute bridge: 3 hiệp × 12 lần","Bird-dog: 3 hiệp × 8 lần mỗi bên","Plank: 3 hiệp × 20–30 giây"]},
 {id:3,name:"Tăng sức bền",focus:"Xen kẽ đi nhanh và chạy chậm",duration:"35–45 phút",need:8,days:14,
  items:["Khởi động 5 phút, rồi xen kẽ chạy chậm 1 phút và đi bộ 2 phút, lặp 8 lần","Lunge: 3 hiệp × 8 lần mỗi chân","Chống đẩy quỳ gối: 3 hiệp × 10 lần","Mountain climber chậm: 3 hiệp × 20 giây","Plank: 3 hiệp × 30–45 giây","Giãn cơ 5 phút"]},
 {id:4,name:"Cardio tăng dần",focus:"Tăng thời gian chạy, thêm bài toàn thân",duration:"40–45 phút",need:8,days:14,
  items:["Chạy chậm 2 phút và đi bộ 1 phút, lặp 8 lần","Jumping jack: 3 hiệp × 30 giây","Squat nhảy nhẹ hoặc squat thường: 3 hiệp × 12 lần","Chống đẩy chuẩn (nếu chưa được thì quỳ gối): 3 hiệp × 8 lần","Burpee không nhảy: 3 hiệp × 6 lần","Plank: 3 hiệp × 45–60 giây"]},
 {id:5,name:"Circuit sức mạnh",focus:"Đốt mỡ bằng bài tập vòng tròn",duration:"40–50 phút",need:8,days:14,
  items:["Khởi động 5 phút","Vòng tròn 4 lượt, nghỉ 60 giây giữa các lượt:","  • Squat 15 lần","  • Chống đẩy 10 lần","  • Lunge xen kẽ 20 lần","  • Mountain climber 30 giây","  • Plank 45 giây","Đi bộ hoặc chạy chậm 10 phút để hạ nhiệt"]},
 {id:6,name:"Bắt đầu HIIT",focus:"Cường độ cao ngắn, nghỉ đủ",duration:"30–40 phút",need:8,days:14,
  items:["Khởi động 5 phút","HIIT 20 giây hết sức, nghỉ 40 giây, lặp 8 lượt, luân phiên:","  • Jump squat, burpee, high knees, mountain climber","Chống đẩy chuẩn: 3 hiệp × 10–12 lần","Plank nghiêng: 2 hiệp × 20 giây mỗi bên","Đi bộ hạ nhiệt và giãn cơ 5–10 phút"]},
 {id:7,name:"Chạy bền",focus:"Chạy liên tục để tăng tiêu hao",duration:"40–50 phút",need:8,days:14,
  items:["Chạy liên tục 20–25 phút ở tốc độ nói chuyện được","Hai buổi mỗi tuần thay bằng HIIT 30 giây chạy nhanh, 30 giây đi bộ × 10 lượt","Squat tạ cơ thể: 4 hiệp × 15 lần","Chống đẩy: 4 hiệp × 12 lần","Plank: 3 hiệp × 60 giây","Giãn cơ 10 phút"]},
 {id:8,name:"Nâng cao",focus:"Tổng hợp, duy trì thói quen lâu dài",duration:"45–60 phút",need:8,days:14,
  items:["Chạy 25–30 phút liên tục","Circuit 5 lượt: burpee 10, jump squat 15, chống đẩy 15, lunge nhảy 20, plank 60 giây","HIIT 30 giây / 30 giây × 10 lượt (1–2 buổi mỗi tuần)","Đi bộ hạ nhiệt và giãn cơ 10 phút","Sau cấp độ này: giữ 4–5 buổi mỗi tuần để duy trì cân nặng"]},
];
