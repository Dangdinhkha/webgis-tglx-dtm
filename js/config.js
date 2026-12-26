// Cấu hình lớp, chú giải và nguồn dữ liệu
var BOUNDS = [[9.90, 104.40], [11.10, 106.80]];

var WC_CLASSES = {
  10: ['Cây gỗ, rừng', '#006400'], 20: ['Cây bụi', '#ffbb22'], 30: ['Đồng cỏ', '#ffff4c'],
  40: ['Đất canh tác (lúa, màu)', '#f096ff'], 50: ['Đất xây dựng', '#fa0000'], 60: ['Đất trống, thực vật thưa', '#b4b4b4'],
  80: ['Mặt nước thường xuyên', '#0064c8'], 90: ['Đất ngập nước có cây thân thảo', '#0096a0'], 95: ['Rừng ngập mặn', '#00cf75']
};
var DEM_CLASSES = {
  1: ['Vùng trũng thấp (< 1 m)', '#253494'], 2: ['Thấp (1 – 2 m)', '#41b6c4'], 3: ['Trung bình (2 – 3 m)', '#c7e9b4'],
  4: ['Cao (3 – 5 m)', '#fed976'], 5: ['Gò cao, chân núi (5 – 20 m)', '#fd8d3c'], 6: ['Đồi núi (> 20 m)', '#8c2d04']
};
var GSW_TRANS = {
  1: ['Nước thường xuyên', '#0000ff'], 2: ['Nước thường xuyên mới', '#22b14c'], 3: ['Mất nước thường xuyên', '#d1102d'],
  4: ['Nước theo mùa', '#99d9ea'], 5: ['Nước theo mùa mới', '#b5e61d'], 6: ['Mất nước theo mùa', '#e6a1aa'],
  7: ['Theo mùa → thường xuyên', '#ff7f27'], 8: ['Thường xuyên → theo mùa', '#ffc90e'],
  9: ['Thường xuyên tạm thời', '#7f7f7f'], 10: ['Theo mùa tạm thời', '#c3c3c3']
};
var FLOOD_CLASSES = {
  1: ['Ngập ngắn ngày (20 – 50% số ảnh)', '#c6dbef'], 2: ['Ngập (50 – 80% số ảnh)', '#6baed6'],
  3: ['Ngập kéo dài (≥ 80% số ảnh)', '#2171b5'], 4: ['Sông, kênh, hồ thường xuyên (JRC)', '#081d58'],
  5: ['Thiếu ảnh không mây (< 2 ảnh)', 'rgba(200,200,200,.55)']
};
var POT_CLASSES = {
  1: ['Nguy cơ thấp: địa hình 1 – 2 m, chưa ghi nhận ngập', '#ffeda0'],
  2: ['Nguy cơ do địa hình: < 1 m, chưa ghi nhận ngập', '#feb24c'],
  3: ['Ngập trong năm lũ lớn (1–2/5 năm hoặc JRC 10–50%)', '#74a9cf'],
  4: ['Ngập thường xuyên mùa lũ (≥ 3/5 năm hoặc JRC ≥ 50%)', '#0570b0'],
  5: ['Mặt nước thường xuyên', '#081d58']
};

var SRC = {
  overture: 'Overture Maps Foundation, bản 2026-11-18 (dữ liệu gốc OpenStreetMap, giấy phép ODbL)',
  du_an: 'Dữ liệu dự án (thư mục Map_DBSCL)',
  dem: 'Copernicus DEM GLO-30 (ESA, 2021), độ phân giải 30 m, cao độ theo EGM2008',
  wc2020: 'ESA WorldCover 10 m 2020 v100 (Zanaga và nnk., 2021)',
  wc2021: 'ESA WorldCover 10 m 2021 v200 (Zanaga và nnk., 2022)',
  gsw: 'JRC Global Surface Water v1.4, 1984 – 2021 (Pekel và nnk., 2016)',
  s2: 'Sentinel-2 L2A (ESA Copernicus), kho COG trên AWS (Element 84); xử lý MNDWI + lớp SCL'
};

// Lớp raster dạng tile (tiles/<id>/{z}/{x}/{y}.png)
var RASTERS = [
  {id: 'dem', group: 'dh', name: 'Mô hình số độ cao (tô màu + bóng địa hình)', src: SRC.dem, maxNative: 12, opacity: 0.75, on: true,
   legend: {type: 'steps', title: 'Độ cao bề mặt (m, EGM2008)',
     steps: [['< 0','#08306b'],['0 – 0,5','#2166ac'],['0,5 – 1','#4393c3'],['1 – 1,5','#92c5de'],['1,5 – 2','#d1e5f0'],['2 – 2,5','#ffffbf'],['2,5 – 3','#e6f598'],['3 – 4','#abdda4'],['4 – 5','#66bd63'],['5 – 8','#1a9850'],['8 – 15','#fee08b'],['15 – 40','#fdae61'],['40 – 150','#d73027'],['150 – 700','#8c510a']],
     note: 'DSM: bao gồm chiều cao cây và nhà; sai số đứng tuyệt đối ~2 – 4 m ở vùng thực phủ dày.'}},
  {id: 'dem_cls', group: 'dh', name: 'Phân cấp địa hình (trũng – thấp – cao)', src: SRC.dem + '; lọc trung vị 5×5', maxNative: 12, opacity: 0.75,
   legend: {type: 'classes', title: 'Phân cấp địa hình', classes: DEM_CLASSES}},
  {id: 'wc2020', group: 'tp', name: 'Thảm phủ ESA WorldCover 2020', src: SRC.wc2020, maxNative: 13, opacity: 0.8,
   legend: {type: 'classes', title: 'Thảm phủ (ESA WorldCover)', classes: WC_CLASSES}},
  {id: 'wc2021', group: 'tp', name: 'Thảm phủ ESA WorldCover 2021', src: SRC.wc2021, maxNative: 13, opacity: 0.8,
   legend: {type: 'classes', title: 'Thảm phủ (ESA WorldCover)', classes: WC_CLASSES,
     note: 'Khác biệt 2020 – 2021 phần lớn do thay đổi thuật toán (v100 → v200), không nên diễn giải là biến đổi thực.'}},
  {id: 'gsw_trans', group: 'tp', name: 'Biến đổi mặt nước 1984 – 2021 (JRC)', src: SRC.gsw + ' – lớp transitions', maxNative: 13, opacity: 0.85,
   legend: {type: 'classes', title: 'Chuyển đổi mặt nước 1984 → 2021', classes: GSW_TRANS}},
  {id: 'gsw_occ', group: 'ng', name: 'Tần suất xuất hiện nước 1984 – 2021 (JRC)', src: SRC.gsw + ' – lớp occurrence', maxNative: 13, opacity: 0.85,
   legend: {type: 'ramp', title: 'Tần suất có nước (% số quan trắc)',
     css: 'linear-gradient(to right,#fff0c8,#c6dbef,#9ecae1,#4292c6,#08519c,#08306b)', ticks: ['1', '10', '25', '50', '75', '100']}},
  {id: 'ngap_tiem_nang', group: 'ng', name: 'Vùng ngập tiềm năng (tổng hợp)', src: 'Tổng hợp: Sentinel-2 mùa lũ 2018, 2022, 2024, 2025, 2026 + JRC GSW + Copernicus DEM', maxNative: 12, opacity: 0.8,
   legend: {type: 'classes', title: 'Vùng ngập tiềm năng', classes: POT_CLASSES,
     note: 'Chỉ số định tính phục vụ khoanh vùng; chưa xét đê bao khép kín và vận hành cống.'}},
  {id: 'lu_2018', group: 'ng', name: 'Lũ 2018 (15/9 – 15/11) – Sentinel-2', src: SRC.s2, maxNative: 12, opacity: 0.85, legend: {type: 'classes', title: 'Mức độ ngập trong mùa lũ', classes: FLOOD_CLASSES, note: 'Tỷ lệ số ảnh không mây có nước (MNDWI > 0) trên tổng số ảnh không mây.'}},
  {id: 'lu_2022', group: 'ng', name: 'Lũ 2022 (15/9 – 15/11) – Sentinel-2', src: SRC.s2, maxNative: 12, opacity: 0.85, legend: {type: 'classes', title: 'Mức độ ngập trong mùa lũ', classes: FLOOD_CLASSES}},
  {id: 'lu_2024', group: 'ng', name: 'Lũ 2024 (15/9 – 15/11) – Sentinel-2', src: SRC.s2, maxNative: 12, opacity: 0.85, legend: {type: 'classes', title: 'Mức độ ngập trong mùa lũ', classes: FLOOD_CLASSES}},
  {id: 'lu_2025', group: 'ng', name: 'Lũ 2025 (15/9 – 15/11) – Sentinel-2', src: SRC.s2, maxNative: 12, opacity: 0.85, legend: {type: 'classes', title: 'Mức độ ngập trong mùa lũ', classes: FLOOD_CLASSES}},
  {id: 'lu_2026', group: 'ng', name: 'Lũ 2026 (15/9 – 15/11) – Sentinel-2', src: SRC.s2, maxNative: 12, opacity: 0.85, legend: {type: 'classes', title: 'Mức độ ngập trong mùa lũ', classes: FLOOD_CLASSES}}
];

var GROUPS = [
  {id: 'rg', name: 'Ranh giới'},
  {id: 'tv', name: 'Thủy văn và trạm quan trắc'},
  {id: 'ct', name: 'Công trình thủy lợi ĐBSCL'},
  {id: 'pvt', name: 'Phân vùng tiêu (mô hình NAM)'},
  {id: 'mk', name: 'Lưu vực sông Mê Công'},
  {id: 'gt', name: 'Giao thông và địa danh'},
  {id: 'dh', name: 'Địa hình'},
  {id: 'tp', name: 'Thảm phủ và biến đổi'},
  {id: 'ng', name: 'Ngập lũ (viễn thám)'}
];
