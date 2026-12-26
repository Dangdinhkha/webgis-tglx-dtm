window.ABOUT_HTML = `
<h2>Nguồn dữ liệu và phương pháp</h2>
<p>WebGIS phục vụ nghiên cứu thủy văn – thủy lực vùng <b>Tứ giác Long Xuyên (TGLX)</b> và <b>Đồng Tháp Mười (ĐTM)</b>. Hệ tọa độ hiển thị: WGS 84 / Web Mercator (EPSG:3857); dữ liệu GeoJSON lưu ở WGS 84 (EPSG:4326). Bản đồ chạy được khi mở trực tiếp <code>index.html</code>, không cần máy chủ; các lớp nền (Esri, OSM, CARTO) cần Internet.</p>

<h3>1. Ranh giới vùng nghiên cứu</h3>
<p>Hai vùng được dựng theo định nghĩa địa lý – thủy văn thường dùng trong các quy hoạch thủy lợi ĐBSCL, bằng cách cắt đa giác lãnh thổ đất liền Việt Nam (Overture Maps, gốc OSM) theo các trục sông, kênh trong lớp <i>MangLuoiSong</i> của dự án:</p>
<ul>
<li><b>TGLX</b> (≈ 4.420 km² tính toán): biên giới Việt Nam – Campuchia (Châu Đốc – Hà Tiên), sông Hậu (Châu Đốc – Long Xuyên), kênh Rạch Giá – Long Xuyên, bờ biển Tây (Rạch Giá – Hà Tiên). Tài liệu thường nêu khoảng 4.900 – 5.000 km²; chênh lệch chủ yếu do cách lấy đường bờ, bãi bồi và đảo ven bờ.</li>
<li><b>ĐTM</b> (≈ 5.540 km² tính toán): biên giới Việt Nam – Campuchia, sông Tiền, sông Vàm Cỏ Tây và kênh Bảo Định (Tân An – Mỹ Tho). Nhiều tài liệu lấy ranh phía Đông tới sông Vàm Cỏ Đông (thêm vùng Đức Huệ), cho diện tích ≈ 6.970 km².</li>
</ul>
<p>Đây là ranh giới tham khảo phục vụ phân tích, không phải ranh giới pháp lý.</p>

<h3>2. Bảng nguồn dữ liệu</h3>
<table>
<tr><th>Lớp</th><th>Nguồn</th><th>Độ phân giải / thời gian</th><th>Ghi chú xử lý</th></tr>
<tr><td>Tỉnh, xã/phường, sông chính, trạm KTTV, lưu vực</td><td>Dữ liệu dự án (Map_DBSCL)</td><td>Ranh giới hành chính hiệu lực 01/07/2025</td><td>Chuyển UTM 48N → WGS 84; giản lược 30 – 80 m; tên sông và trạm (TramTV_2) chuyển mã TCVN3 (ABC) → Unicode</td></tr>
<tr><td>Giao thông, đô thị, núi, khu bảo tồn, kênh rạch có tên</td><td>Overture Maps Foundation, bản 2026-11-18 (gốc OpenStreetMap, ODbL)</td><td>Vector</td><td>Chọn đường cao tốc, quốc lộ, đường tỉnh; số hiệu QL từ quan hệ tuyến OSM</td></tr>
<tr><td>Mô hình số độ cao</td><td>Copernicus DEM GLO-30 (ESA/Airbus), bản 2021</td><td>1″ (~30 m), cao độ EGM2008</td><td>Ghép 15 mảnh; tô màu + bóng địa hình; phân cấp sau lọc trung vị 5×5</td></tr>
<tr><td>Thảm phủ</td><td>ESA WorldCover v100 (2020) và v200 (2021)</td><td>10 m</td><td>Hiển thị đến zoom 13; thống kê ở lưới ~60 m</td></tr>
<tr><td>Mặt nước dài hạn</td><td>JRC Global Surface Water v1.4 (1984 – 2021)</td><td>30 m</td><td>Lớp occurrence, seasonality, transitions</td></tr>
<tr><td>Ngập mùa lũ 2018, 2022, 2024, 2025, 2026</td><td>Sentinel-2 L2A (kho COG AWS – Element 84)</td><td>Tổng hợp ~60 m, 15/9 – 15/11 từng năm, ~730 cảnh</td><td>Xem mục 4</td></tr>
</table>

<h3>3. Phân cấp địa hình</h3>
<p>Copernicus GLO-30 là mô hình bề mặt (DSM): cao độ gồm cả tán cây, nhà cửa và đê bao. Để phân cấp, DSM được lọc trung vị 5×5 (~150 m) rồi chia 6 cấp: &lt; 1 m (trũng thấp), 1 – 2 m (thấp), 2 – 3 m (trung bình), 3 – 5 m (cao), 5 – 20 m (gò cao, chân núi), &gt; 20 m (đồi núi). Cao độ theo geoid EGM2008, <b>chưa quy đổi về hệ cao độ quốc gia Hòn Dấu</b>; ở ĐBSCL chênh lệch hai mặt chuẩn cỡ vài chục cm, cần hiệu chỉnh bằng mốc thủy chuẩn khi dùng định lượng. FABDEM (DEM đã loại cây và nhà) chưa tải được từ môi trường xử lý; nếu có, nên thay thế cho lớp phân cấp.</p>

<h3>4. Ngập mùa lũ từ Sentinel-2</h3>
<ol>
<li>Lấy tất cả cảnh Sentinel-2 L2A của 9 mảnh MGRS (48PVR – 48PXT) từ 15/9 đến 15/11 mỗi năm, mây cảnh &lt; 90%.</li>
<li>Mặt nạ mây bằng lớp SCL (giữ các lớp 2, 4, 5, 6, 7). Nước khi MNDWI = (B03 − B11)/(B03 + B11) &gt; 0 hoặc SCL = 6.</li>
<li>Với mỗi điểm ảnh: tỷ lệ ngập = số lần có nước / số lần quan trắc không mây. Ngập khi tỷ lệ ≥ 50%; nhỏ hơn 2 lần quan trắc thì coi là thiếu dữ liệu.</li>
<li>Trừ mặt nước thường xuyên (JRC seasonality = 12 tháng) khi tính diện tích ngập.</li>
</ol>
<p><b>Hạn chế:</b> ảnh quang học bị mây che nhiều trong mùa lũ (2022 và 2025 thiếu dữ liệu đáng kể ở TGLX và ĐTM); lúa thu đông đang phát triển trong ô đê bao có thể bị nhận là không ngập; ruộng mới bơm nước có thể bị nhận là ngập. Năm 2018 là năm lũ lớn nhất trong giai đoạn có Sentinel-2. Để có kết quả đầy đủ hơn nên dùng Sentinel-1 (radar, xuyên mây): kịch bản Google Earth Engine kèm theo trong thư mục <code>gee/</code>.</p>

<h3>5. Vùng ngập tiềm năng (tổng hợp)</h3>
<table>
<tr><th>Cấp</th><th>Tiêu chí</th></tr>
<tr><td>5 – Mặt nước thường xuyên</td><td>JRC seasonality = 12 tháng</td></tr>
<tr><td>4 – Ngập thường xuyên mùa lũ</td><td>Ngập (≥ 50% số ảnh) trong ≥ 3/5 năm phân tích, hoặc JRC occurrence ≥ 50%</td></tr>
<tr><td>3 – Ngập trong năm lũ lớn</td><td>Ngập trong 1 – 2/5 năm, hoặc JRC occurrence 10 – 50%</td></tr>
<tr><td>2 – Nguy cơ do địa hình</td><td>Chưa ghi nhận ngập, cao độ &lt; 1 m</td></tr>
<tr><td>1 – Nguy cơ thấp</td><td>Chưa ghi nhận ngập, cao độ 1 – 2 m</td></tr>
</table>
<p>Chỉ số mang tính định tính, chưa xét hệ thống đê bao khép kín, cống và vận hành, nên phản ánh khả năng ngập tự nhiên hơn là ngập thực tế trong ô bao.</p>

<h3>6. Truy vấn tại điểm</h3>
<p>Nhấp vào bản đồ để xem cao độ trung bình, thảm phủ, tần suất nước JRC, tỷ lệ ảnh có nước từng năm lũ và cấp ngập tiềm năng. Giá trị lấy từ lưới tổng hợp ~300 m nhúng sẵn, nên chỉ mang tính tham khảo nhanh; giá trị chi tiết xem trong các GeoTIFF ở thư mục <code>raster/</code>.</p>


<h3>8. Bổ sung 02/12/2026: công trình thủy lợi, trạm Mê Công, nhãn sông kênh, bản đồ nền</h3>
<ul>
<li><b>Công trình thủy lợi ĐBSCL</b> (3 mức): (1) danh mục 15 công trình lớn (Cái Lớn – Cái Bé, đập Ba Lai, Láng Thé, Cần Chông, Vàm Bến Tre, An Hóa, Tắc Thủ, Ninh Quới, Trà Sư, Tha La, âu Rạch Chanh…) kèm hệ thống, chức năng, độ tin cậy vị trí; (2) toàn bộ đối tượng OpenStreetMap có thẻ <i>waterway = dam, weir, sluice_gate, lock_gate, floodgate</i> trong vùng 8,4–11,3°B, 104,3–106,86°Đ (truy vấn Overpass ngày 02/12/2026); (3) cống trên đường giao thông có tên “Cống …” (Overture Maps). Vị trí ghi “gần đúng” được suy ra tại hợp lưu sông/kênh, cần đối chiếu với hồ sơ thiết kế. OSM ở ĐBSCL còn thiếu nhiều cống; nên bổ sung từ cơ sở dữ liệu của Tổng cục Thủy lợi/ Sở NN&MT các tỉnh khi có.</li>
<li><b>Đập thủy điện lưu vực Mê Công</b>: 22 đập trên dòng chính Lan Thương – Mê Công và các sông nhánh lớn (Sê San, Srêpốk, Mun, Nam Theun, Nam Ngum). Vị trí theo OSM; 4 đập ở Trung Quốc chưa có trên OSM nên lấy tọa độ gần đúng. Công suất, năm vận hành là giá trị tham khảo (MRC, Open Development Mekong).</li>
<li><b>Trạm thủy văn chính dòng Mê Công</b>: 8 trạm từ tệp <i>Tram TV_MK_map.TAB</i> (Chiang Saen → Kampong Cham). Tên trong tệp là chữ Latin không dấu nên không cần chuyển mã. Hai bản ghi cuối (Kampong Cham, Kratie) bị lệch cột và điểm vẽ lệch 10–25 km, nên dùng tọa độ tham khảo MRC; Stung Treng dùng tọa độ thuộc tính. Diện tích lưu vực các trạm thiếu số liệu lấy theo MRC.</li>
<li><b>Phân vùng tiêu Biển Hồ – Kratie</b>: 17 vùng (16 tiểu lưu vực mô hình NAM/MIKE 11 RR và mặt nước Biển Hồ) từ tệp dự án <i>TieuVung_BienHo_Kratie_HOAN_CHINH_v5_UTM48N.shp</i>. Chuyển từ UTM 48N sang WGS 84 và đơn giản hóa hình học với dung sai 40 m (scripts/tieu_vung.py). Màu tô thể hiện mức sai lệch giữa diện tích GIS và diện tích khai báo trong mô hình RR11 (≤ 5%, 5 – 15%, &gt; 15%); popup nêu đầy đủ thông số NAM (Umax, Lmax, CQOF, CKIF, CK1,2, TOF, TIF, TG, CKBF).</li>
<li><b>Tiêu vùng ĐBSCL</b>: 120 tiểu vùng (tổng ~39.300 km²) từ tệp dự án <i>PhanVung_120/TieuVung_120_UTM48N.shp</i>, chia 12 nhóm: vùng ngọt N1 – N4, vùng lợ (chuyển tiếp) L1 – L5, vùng mặn M1 – M3. Chuyển UTM 48N → WGS 84, dung sai đơn giản hóa 25 m; nhãn đặt tại điểm lbl_lon/lbl_lat của tệp gốc.</li>
<li><b>Tiêu vùng Đồng Nai</b>: 11 tiểu vùng DN_01 – DN_11 (tổng ~33.700 km²) từ tệp dự án <i>TieuVung_DongNai_11TV_HOAN_CHINH_v5_UTM48N.shp</i>, chuyển UTM 48N → WGS 84, dung sai đơn giản hóa 30 m. Các tiểu vùng chưa có thông số mô hình RR11 (trạng thái CHUA_CO_RR11).</li>
<li><b>Nhãn sông, kênh</b>: đặt dọc tuyến, xoay theo hướng dòng, hiện dần theo mức phóng (sông chính từ zoom 8, kênh nhỏ từ zoom 12). Lớp kênh rạch OSM mở rộng ra toàn ĐBSCL (900 tuyến có tên).</li>
<li><b>Bản đồ nền</b>: nền CARTO nay yêu cầu khóa API nên được thay bằng nền Esri (xám nhạt, ảnh vệ tinh + nhãn, đường phố, địa hình) chạy không cần khóa. Có thể thêm nền MapTiler, Thunderforest, Stadia bằng cách dán khóa vào <i>js/keys.js</i>. Nền OpenStreetMap chỉ hoạt động khi chạy qua <i>chay_webgis.bat</i> (máy chủ cục bộ).</li>
</ul>

<h3>7. Trích dẫn</h3>
<ul style="font-size:12px">
<li>European Space Agency (2021). Copernicus Global Digital Elevation Model GLO-30. doi:10.5270/ESA-c5d3d65</li>
<li>Zanaga, D. và nnk. (2021, 2022). ESA WorldCover 10 m 2020 v100; 2021 v200. doi:10.5281/zenodo.5571936; 10.5281/zenodo.7254221</li>
<li>Pekel, J.-F., Cottam, A., Gorelick, N., Belward, A. S. (2016). High-resolution mapping of global surface water and its long-term changes. Nature 540, 418–422.</li>
<li>Lehner, B., Grill, G. (2013). Global river hydrography and network routing: HydroSHEDS. Hydrological Processes 27(15).</li>
<li>Overture Maps Foundation (2026). Overture Maps Data, release 2026-11-18; © OpenStreetMap contributors (ODbL).</li>
<li>Mekong River Commission (MRC). Mạng lưới trạm thủy văn dòng chính; cơ sở dữ liệu đập thủy điện lưu vực Mê Công.</li>
<li>© OpenStreetMap contributors (ODbL), truy vấn qua Overpass API ngày 02/12/2026.</li>
<li>Copernicus Sentinel-2 data 2018 – 2026, xử lý bởi nhóm dự án.</li>
</ul>
`;
