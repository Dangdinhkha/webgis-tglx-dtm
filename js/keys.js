// ======================================================================
//  KHÓA API CHO BẢN ĐỒ NỀN (tùy chọn)
//  WebGIS chạy được KHÔNG cần khóa: nền mặc định là Esri (xám nhạt, ảnh vệ tinh, địa hình).
//  Muốn thêm nền đẹp hơn, đăng ký khóa miễn phí rồi dán vào giữa hai dấu nháy bên dưới:
//
//  1) MapTiler (khuyên dùng, ~100.000 lượt tải/tháng miễn phí)
//     - Vào https://cloud.maptiler.com/account/keys/ → Sign up (email hoặc Google)
//     - Trang "API keys" đã có sẵn "Default key" → bấm Copy.
//     - Nên giới hạn khóa: bấm vào khóa → "Allowed HTTP origins" (để trống nếu mở bằng file://).
//  2) Thunderforest (150.000 tile/tháng cho cá nhân, nghiên cứu)
//     - https://manage.thunderforest.com/users/sign_up → chọn gói "Hobby Project" → mục "API Key".
//  3) Stadia Maps (200.000 credit/tháng, phi thương mại)
//     - https://client.stadiamaps.com/signup/ → tạo "Property" → "Add API key".
//     - Lưu ý: Stadia khuyến nghị xác thực theo tên miền; với file:// cần dùng API key.
//  CARTO: nền CARTO hiện trả về ô "API KEY REQUIRED" khi không có khóa; khóa CARTO chỉ cấp qua tài khoản
//  CARTO (carto.com/basemaps), nên WebGIS thay nền CARTO bằng Esri xám nhạt có giao diện tương tự.
//
//  default: tên nền hiển thị khi mở (để trống = "Nền xám nhạt (Esri)"), ví dụ 'MapTiler Streets (API key)'
// ======================================================================
window.BASEMAP_KEYS = {
  maptiler: '',
  thunderforest: '',
  stadia: '',
  default: ''
};
