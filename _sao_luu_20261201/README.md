# WebGIS thủy văn vùng Tứ giác Long Xuyên và Đồng Tháp Mười

**Cách mở:** nhấp đúp `index.html` (Chrome, Edge, Firefox). Không cần cài đặt hay máy chủ. Các lớp nền (ảnh vệ tinh Esri, OSM, CARTO) cần Internet; mọi lớp chuyên đề chạy ngoại tuyến.
Nếu trình duyệt chặn tệp cục bộ, chạy trong thư mục này: `python -m http.server 8000` rồi mở http://localhost:8000.

## Cấu trúc thư mục
| Thư mục | Nội dung |
|---|---|
| `index.html`, `js/`, `css/`, `lib/` | Ứng dụng (Leaflet 1.9.4) |
| `data/` | Lớp vector dạng JS (GeoJSON nhúng), thống kê vùng, lưới truy vấn ~300 m |
| `geojson/` | Bản GeoJSON (WGS 84) của các lớp vector để mở bằng QGIS/ArcGIS |
| `tiles/` | Tile PNG XYZ (zoom 8–12/13) của các lớp raster |
| `raster/` | GeoTIFF nén: DEM (cm), phân cấp địa hình, tỷ lệ ngập Sentinel-2 từng năm, vùng ngập tiềm năng |
| `gee/` | Kịch bản Google Earth Engine: ngập lũ Sentinel-1; biến đổi thảm phủ Dynamic World, ESRI LULC |
| `scripts/` | Mã Python đã dùng để xử lý (tái lập kết quả) |

## Lớp dữ liệu
- Ranh giới: vùng TGLX và ĐTM (dựng theo trục sông, kênh), tỉnh, xã/phường, lưu vực HydroBASINS.
- Thủy văn: mạng lưới sông dự án (tên đã chuyển TCVN3 → Unicode), kênh rạch có tên (OSM), 193 trạm KTTV/mặn, 31 trạm thủy văn cấp I–III.
- Giao thông và địa danh (Overture Maps 2026-11-18, gốc OSM): cao tốc, quốc lộ, đường tỉnh; đô thị; núi; khu bảo tồn.
- Địa hình: Copernicus GLO-30 (tô màu + bóng địa hình), phân 6 cấp.
- Thảm phủ: ESA WorldCover 2020, 2021; biến đổi mặt nước JRC 1984–2021.
- Ngập: tần suất nước JRC; ngập mùa lũ 2018, 2022, 2024, 2025, 2026 (Sentinel-2); vùng ngập tiềm năng tổng hợp.

Phương pháp, hạn chế và trích dẫn: nút **“Nguồn dữ liệu & phương pháp”** trong ứng dụng.

## Thêm kết quả GEE vào WebGIS
Chạy kịch bản trong `gee/`, tải GeoTIFF từ Google Drive (thư mục KC08_WebGIS) về `raster/`, sau đó có thể cắt tile bằng `scripts/tiler.py` (hàm `make_tiles`) và khai báo thêm một mục trong `js/config.js` (mảng `RASTERS`).
