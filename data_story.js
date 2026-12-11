// ====== CỐT TRUYỆN CHÍNH: ĐẮC MA TÁN TIÊN ======
// THÊM CHƯƠNG MỚI: thêm một mục vào STORY. when(s) trả true thì chương tự hiện (mỗi đời một lần).
// Cảnh: img ("embe" | "8" | "16" | "me"), title, text[], choices[] (t: lựa chọn, res: kết quả, eff: cộng chỉ số, tam: Đạo Tâm, can: linh căn ẩn)
const STORY = [
{ id: "khoinguyen", chap: "Khởi Nguyên", sub: "Đứa trẻ dưới chân núi", when: s => s.newLife, scenes: [
  { img: "embe", title: "Đêm mưa bão", text: ["Đại lục Thương Lan, thôn Thanh Khê. Một vệt lưu tinh xé màn mưa, rơi xuống bìa rừng.", "Vợ chồng thợ săn họ Lâm tìm thấy một đứa trẻ quấn tã, bên mình là mảnh ngọc bội nứt vỡ, không chút linh khí."] },
  { img: "embe", title: "Ba tuổi", text: ["Một đạo sĩ vân du ghé xin nước, nhìn ngươi hồi lâu: “Phàm thai, kinh mạch bế tắc, thần hồn lại tĩnh lặng lạ thường.”", "Ông để lại một cuốn sách tranh cũ nát rồi đi mất."], choices: [
    { t: "Lật xem sách tranh", res: "Những hình người ngồi thở trong tranh in sâu vào trí nhớ.", eff: { thuc: 3 } },
    { t: "Ôm ngọc bội chạy chơi", res: "Ngươi chạy nhảy suốt ngày, gân cốt cứng cáp hơn bạn đồng lứa.", eff: { can: 3 } }] },
]},
{ id: "khaimo", chap: "Khai Mở", sub: "Những vết xước tuổi thơ", when: s => s.newLife, scenes: [
  { img: "8", title: "Tám tuổi", text: ["Ngươi hái thuốc, đốn củi, tự học chữ qua cuốn sách tranh.", "Năm ấy đại hạn. Một con Linh Hồ bị thương từ rừng sâu chạy ra, dân làng hò nhau vây bắt."], choices: [
    { t: "Lén cứu và băng bó nó", res: "Linh Hồ dẫn ngươi tới một gốc linh thảo sắp chín mà nó canh giữ.", eff: { van: 5 }, tam: 10, can: "Mộc / Thủy" },
    { t: "Dẫn thợ săn tiêu diệt", res: "Nội đan đổi được lương thực, cả thôn qua cơn đói.", eff: { stone: 30 }, tam: -5, can: "Kim" },
    { t: "Ẩn mình chờ thời", res: "Hai bên cùng kiệt sức, ngươi lặng lẽ hái lấy linh thảo.", eff: { thuc: 3, than: 2 }, tam: 0, can: "Hỏa" }] },
  { img: "8", title: "Luyện Khí", text: ["Đêm ấy, lần đầu ngươi cảm nhận được thiên địa linh khí, vô thức bước vào Luyện Khí tầng 1."] },
]},
{ id: "tiendo", chap: "Bước Ngoặt", sub: "Cánh cửa tiên đồ", when: s => s.newLife, scenes: [
  { img: "16", title: "Mười sáu tuổi", text: ["Tin Thăng Tiên Đại Hội của Vân Hải Tông lan tới bình nguyên.", "Ngay trước ngày lên đường, một toán tán tu tà đạo kéo vào thôn, truy tìm bảo vật liên quan tới mảnh ngọc bội."] },
  { img: "16", title: "Trận chiến đầu tiên", text: ["Thanh Khê sắp bị tàn sát. Ngươi chỉ có chút linh lực góp nhặt suốt tám năm."], choices: [
    { t: "Chính diện cầm chân địch", res: "Ngươi đẫm máu giữ đầu thôn cho tới khi đội tuần tra Vân Hải Tông giáng xuống.", eff: { can: 4 }, tam: 5 },
    { t: "Dụ địch vào bẫy trong rừng", res: "Địa hình thành vũ khí. Kẻ địch loay hoay tới lúc đội tuần tra Vân Hải Tông ập đến.", eff: { thuc: 4 }, tam: 0 }] },
  { img: "me", title: "Vấn Đạo", text: ["Ngọc bội cộng hưởng với bia đá khảo nghiệm. Ngươi được đặc cách làm đệ tử ngoại môn Vân Hải Tông.", "Trên linh chu xuyên tầng mây, ngươi ngoái nhìn Thanh Khê nhỏ dần. Tiên lộ bắt đầu."] },
]},
];
