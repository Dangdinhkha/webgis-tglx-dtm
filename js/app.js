/* WebGIS TGLX – ĐTM : ứng dụng chính (Leaflet 1.9.4) */
(function () {
  'use strict';
  var D = window.DATA || {};
  var fmt = function (v, d) {
    if (v === null || v === undefined || v === '' || (typeof v === 'number' && isNaN(v))) return '–';
    if (typeof v === 'number') return v.toLocaleString('vi-VN', {maximumFractionDigits: d === undefined ? 1 : d});
    return String(v);
  };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); };
  function table(rows, src) {
    var h = '<table class="pp">';
    rows.forEach(function (r) { if (r[1] !== null && r[1] !== undefined && r[1] !== '' && r[1] !== '–') h += '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>'; });
    h += '</table>';
    if (src) h += '<div class="src">Nguồn: ' + src + '</div>';
    return h;
  }

  // ---------- Bản đồ & lớp nền ----------
  var map = L.map('map', {zoomControl: true, preferCanvas: true, minZoom: 4, maxZoom: 18}).fitBounds(BOUNDS);
  map.createPane('rasters'); map.getPane('rasters').style.zIndex = 300;
  map.createPane('polys'); map.getPane('polys').style.zIndex = 410;
  map.createPane('lines'); map.getPane('lines').style.zIndex = 420;
  map.createPane('pts'); map.getPane('pts').style.zIndex = 450;
  var canvasPolys = L.canvas({pane: 'polys'}), canvasLines = L.canvas({pane: 'lines', tolerance: 4});

  // Lớp nền: mặc định dùng Esri (không cần API key, chạy được khi mở trực tiếp index.html).
  // OSM/CARTO yêu cầu trang có địa chỉ http(s) (Referer) hoặc API key nên dễ bị chặn khi mở file://.
  var esri = function (svc, o) { return L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/' + svc + '/MapServer/tile/{z}/{y}/{x}', o); };
  var K = window.BASEMAP_KEYS || {};
  var BASES = {
    'Nền xám nhạt (Esri)': L.layerGroup([esri('Canvas/World_Light_Gray_Base', {maxZoom: 16, maxNativeZoom: 16, attribution: 'Nền: Esri, HERE, Garmin, © OpenStreetMap'}), esri('Canvas/World_Light_Gray_Reference', {maxZoom: 16, maxNativeZoom: 16})]),
    'Ảnh vệ tinh + nhãn (Esri)': L.layerGroup([esri('World_Imagery', {maxZoom: 18, attribution: 'Ảnh: Esri, Maxar, Earthstar Geographics'}), esri('Reference/World_Boundaries_and_Places', {maxZoom: 18})]),
    'Ảnh vệ tinh (Esri)': esri('World_Imagery', {maxZoom: 18, attribution: 'Ảnh: Esri, Maxar, Earthstar Geographics'}),
    'Bản đồ đường phố (Esri)': esri('World_Street_Map', {maxZoom: 18, attribution: 'Esri, HERE, Garmin, © OpenStreetMap'}),
    'Địa hình (Esri)': esri('World_Topo_Map', {maxZoom: 18, attribution: 'Esri, HERE, Garmin, USGS'}),
    'OpenStreetMap (cần chạy qua chay_webgis.bat)': L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19, attribution: '© OpenStreetMap contributors'})
  };
  if (K.maptiler) BASES['MapTiler Streets (API key)'] = L.tileLayer('https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=' + K.maptiler, {tileSize: 512, zoomOffset: -1, maxZoom: 19, attribution: '© MapTiler © OpenStreetMap contributors'});
  if (K.thunderforest) BASES['Thunderforest Landscape (API key)'] = L.tileLayer('https://tile.thunderforest.com/landscape/{z}/{x}/{y}.png?apikey=' + K.thunderforest, {maxZoom: 19, attribution: '© Thunderforest, © OpenStreetMap contributors'});
  if (K.stadia) BASES['Stadia Alidade Smooth (API key)'] = L.tileLayer('https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}.png?api_key=' + K.stadia, {maxZoom: 20, attribution: '© Stadia Maps © OpenMapTiles © OpenStreetMap'});
  BASES['Không nền'] = L.layerGroup();
  var currentBase = BASES[K.default && BASES[K.default] ? K.default : 'Nền xám nhạt (Esri)'].addTo(map);
  L.control.scale({metric: true, imperial: false, position: 'bottomleft'}).addTo(map);

  // ---------- Lớp raster ----------
  var R = {};
  RASTERS.forEach(function (c) {
    R[c.id] = L.tileLayer('tiles/' + c.id + '/{z}/{x}/{y}.png', {
      pane: 'rasters', opacity: c.opacity, maxNativeZoom: c.maxNative, maxZoom: 18, minZoom: 7,
      bounds: L.latLngBounds(BOUNDS).pad(0.02), errorTileUrl: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      attribution: c.src
    });
  });

  // ---------- Lớp vector ----------
  var V = {};
  var regionColor = {TGLX: '#b2182b', DTM: '#7b3294'};
  V.vung = L.geoJSON(D.vung_nghien_cuu, {
    renderer: canvasPolys,
    style: function (f) { return {color: regionColor[f.properties.ma], weight: 3, dashArray: '8 5', fillColor: regionColor[f.properties.ma], fillOpacity: 0.06}; },
    onEachFeature: function (f, l) { l.bindPopup(function () { return regionPopup(f.properties); }, {maxWidth: 380}); }
  });
  var regionLabels = L.layerGroup();
  (D.vung_nghien_cuu.features || []).forEach(function (f) {
    var c = f.properties.ma === 'TGLX' ? [10.36, 104.98] : [10.66, 105.82];
    L.marker(c, {icon: L.divIcon({className: 'lbl region', html: '<span style="color:' + regionColor[f.properties.ma] + '">' + f.properties.ten + '</span>', iconSize: [240, 20], iconAnchor: [120, 10]}), interactive: false, pane: 'pts'}).addTo(regionLabels);
  });
  V.vung_group = L.layerGroup([V.vung, regionLabels]);

  V.tinh = L.geoJSON(D.tinh, {renderer: canvasPolys, style: {color: '#444', weight: 1.8, fill: false},
    onEachFeature: function (f, l) { l.bindTooltip(f.properties.ten, {sticky: true}); }});
  V.xa = L.geoJSON(D.xa, {
    renderer: canvasPolys, style: {color: '#8a8f96', weight: 0.6, fillOpacity: 0, fillColor: '#fff'},
    onEachFeature: function (f, l) {
      var p = f.properties;
      l.bindPopup(function () {
        return '<h4>' + esc(p.TenXa) + '</h4>' + table([
          ['Tỉnh/thành', p.TenTinh], ['Loại đơn vị', p.LoaiDV], ['Mã xã', p.MaXa],
          ['Dân số 2025', fmt(p.DanSo2025, 0) + ' người'], ['Diện tích', fmt(p.DT_km2, 2) + ' km²'], ['Mật độ', fmt(p.MatDo, 0) + ' người/km²'],
          ['Huyện cũ', p.HuyenCu], ['Tỉnh cũ', p.TinhCu], ['Sáp nhập từ', p.SapNhap], ['Trụ sở', p.TruSo], ['Hiệu lực', p.HieuLuc]
        ], SRC.du_an + ' – RanhGioiXa (NQ 202/2025/QH15)') + queryHtml(l.getBounds().getCenter());
      });
      l.on('mouseover', function () { l.setStyle({weight: 2, color: '#0b5d8f'}); });
      l.on('mouseout', function () { V.xa.resetStyle(l); });
    }
  });
  V.luuvuc = L.geoJSON(D.luu_vuc, {renderer: canvasPolys, style: {color: '#1b7837', weight: 1.5, dashArray: '3 4', fillOpacity: 0.04, fillColor: '#1b7837'},
    onEachFeature: function (f, l) { var p = f.properties; l.bindPopup('<h4>Lưu vực HydroBASINS cấp 6</h4>' + table([['HYBAS_ID', p.HYBAS_ID], ['Mã Pfafstetter', p.PFAF_ID], ['Diện tích tiểu lưu vực', fmt(p.SUB_AREA, 0) + ' km²'], ['Diện tích lưu vực thượng nguồn', fmt(p.UP_AREA, 0) + ' km²'], ['Ven biển', p.COAST ? 'Có' : 'Không']], SRC.du_an + ' – LuuVuc_chinh (HydroBASINS, Lehner & Grill 2013)')); }});

  // Sông
  var mainNames = /^(Sông Tiền|Sông Hậu|Sông Vàm Cỏ Tây|Sông Vàm Cỏ|Sông Vàm Nao|Sông Cổ Chiên|Sông Hàm Luông|Sông Cái Lớn|Sông Giang Thành)$/;
  V.song = L.geoJSON(D.song_chinh, {
    renderer: canvasLines,
    style: function (f) { var p = f.properties, w = p.BeRongsong || 30; return {color: '#1f78b4', weight: mainNames.test(p.TENSONG) ? 3.2 : Math.max(1, Math.min(2.4, w / 60)), opacity: 0.9}; },
    onEachFeature: function (f, l) {
      var p = f.properties;
      l.bindTooltip(p.TENSONG || '', {sticky: true, className: ''});
      l.bindPopup(function () {
        return '<h4>' + esc(p.TENSONG || 'Sông/kênh') + '</h4>' + table([
          ['Loại', p.KENH_SONG], ['Đổ vào', p.DO_VAO], ['Hệ thống sông', p.THUOCHTSON], ['Chiều dài', fmt(p.DAIKM, 1) + ' km'],
          ['Diện tích lưu vực', p.DTKM2 ? fmt(p.DTKM2, 0) + ' km²' : null], ['Bề rộng sông', p.BeRongsong ? fmt(p.BeRongsong, 0) + ' m' : null],
          ['Chảy qua', p.DS_TINH], ['Mã sông', p.SONG_ID_CU]
        ], SRC.du_an + ' – MangLuoiSong (đã chuyển mã TCVN3 → Unicode)');
      });
    }
  });
  // Nhãn tên sông, kênh đặt dọc theo tuyến (xoay theo hướng dòng)
  function lineLabels(fc, key, minZ, cls, skip) {
    var g = L.layerGroup(), done = {};
    (fc.features || []).forEach(function (f) {
      var n = f.properties[key]; if (!n || (skip && skip[n])) return;
      var parts = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : [];
      var best = null, bl = 0;
      parts.forEach(function (c) { var l = 0; for (var i = 1; i < c.length; i++) l += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]); if (l > bl) { bl = l; best = c; } });
      if (!best || best.length < 2) return;
      if (done[n] && done[n] >= bl) return; done[n] = bl;
      function at(frac) { var tgt = bl * frac, acc = 0; for (var i = 1; i < best.length; i++) { var d = Math.hypot(best[i][0] - best[i - 1][0], best[i][1] - best[i - 1][1]); if (acc + d >= tgt) { var t = d ? (tgt - acc) / d : 0; return L.latLng(best[i - 1][1] + t * (best[i][1] - best[i - 1][1]), best[i - 1][0] + t * (best[i][0] - best[i - 1][0])); } acc += d; } return L.latLng(best[best.length - 1][1], best[best.length - 1][0]); }
      var m = L.marker(at(0.5), {interactive: false, pane: 'pts', icon: L.divIcon({className: 'lbl ' + cls, html: '<span>' + esc(n) + '</span>', iconSize: [0, 0]})});
      m._a = at(0.42); m._b = at(0.58); m._ends = [at(0.02), at(0.98)]; m._minZ = minZ(f.properties, bl * 111); m._n = n; g.addLayer(m);
    });
    g._isLineLabels = true; return g;
  }
  function placeLineLabels(g) {
    var z = map.getZoom();
    g.eachLayer(function (m) {
      var el = m.getElement(); if (!el) return;
      var px = map.latLngToLayerPoint(m._ends[0]).distanceTo(map.latLngToLayerPoint(m._ends[1]));
      var show = z >= m._minZ && px > m._n.length * 6.5;
      el.style.display = show ? '' : 'none'; if (!show) return;
      var p1 = map.latLngToLayerPoint(m._a), p2 = map.latLngToLayerPoint(m._b);
      var ang = Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI; if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
      el.firstChild.style.transform = 'translate(-50%,-50%) rotate(' + ang.toFixed(1) + 'deg)';
    });
  }
  var riverLabels = lineLabels(D.song_chinh, 'TENSONG', function (p, km) { return mainNames.test(p.TENSONG) ? 8 : (p.DAIKM || km) > 40 ? 9 : (p.DAIKM || km) > 15 ? 10 : 11; }, 'river');
  V.song_group = L.layerGroup([V.song, riverLabels]);

  V.kenh = L.geoJSON(D.kenh_osm, {renderer: canvasLines,
    style: function (f) { return {color: f.properties.loai === 'Kênh' ? '#41b6c4' : '#2c7fb8', weight: f.properties.loai === 'Rạch, suối' ? 0.9 : 1.3, opacity: 0.9}; },
    onEachFeature: function (f, l) { var p = f.properties; l.bindTooltip(p.ten, {sticky: true}); l.bindPopup('<h4>' + esc(p.ten) + '</h4>' + table([['Loại', p.loai], ['Chiều dài (trong ĐBSCL, gần đúng)', fmt(p.len_km, 1) + ' km']], SRC.overture)); }});
  var songNames = {}; (D.song_chinh.features || []).forEach(function (f) { songNames[f.properties.TENSONG] = 1; });
  var kenhLabels = lineLabels(D.kenh_osm, 'ten', function (p) { return p.len_km > 40 ? 10 : p.len_km > 12 ? 11 : 12; }, 'canal', songNames);
  V.kenh_group = L.layerGroup([V.kenh, kenhLabels]);

  // Trạm
  var projColor = {HYCOS: '#d7301f', WB4: '#2171b5', WB5: '#238b45', HHXX: '#6a51a3'};
  V.tram = L.geoJSON(D.tram_kttv, {
    pointToLayer: function (f, ll) { return L.circleMarker(ll, {pane: 'pts', radius: 4.5, color: '#222', weight: 1, fillColor: projColor[f.properties.project_na] || '#999', fillOpacity: 0.95}); },
    onEachFeature: function (f, l) {
      var p = f.properties;
      l.bindTooltip(p.station_na || '', {direction: 'top', offset: [0, -4]});
      l.bindPopup(function () {
        return '<h4>Trạm ' + esc(p.station_na || '') + '</h4>' + table([
          ['Dự án/mạng lưới', p.project_na], ['Đơn vị quản lý', p.reg_name], ['Địa chỉ', p.address], ['Tỉnh', p.province_n], ['Huyện', p.district_n], ['Xã', p.commune_na],
          ['Mức báo động I', p.mnbd1], ['Mức báo động II', p.mnbd2], ['Mức báo động III', p.mnbd3], ['Mực nước lũ lịch sử', p.mnluls],
          ['Tọa độ', f.geometry.coordinates[1].toFixed(5) + ', ' + f.geometry.coordinates[0].toFixed(5)]
        ], SRC.du_an + ' – TramTV') + queryHtml(L.latLng(f.geometry.coordinates[1], f.geometry.coordinates[0]));
      });
    }
  });
  V.tram2 = L.geoJSON(D.tram_tv_cap, {
    pointToLayer: function (f, ll) { var lv = f.properties.Sta_level; var s = lv === 'I' ? 9 : lv === 'II' ? 7.5 : 6;
      return L.marker(ll, {pane: 'pts', icon: L.divIcon({className: '', html: '<div style="width:' + s * 2 + 'px;height:' + s * 2 + 'px;background:#ffd400;border:1.5px solid #222;transform:rotate(45deg)"></div>', iconSize: [s * 2, s * 2], iconAnchor: [s, s]})}); },
    onEachFeature: function (f, l) { var p = f.properties;
      l.bindTooltip(p.Station + ' (cấp ' + p.Sta_level + ')', {direction: 'top'});
      l.bindPopup('<h4>Trạm thủy văn ' + esc(p.Station) + '</h4>' + table([['Tên tiếng Anh', p.Station_en], ['Sông', p.River], ['Hệ thống sông', p.River_syst], ['Cấp trạm', p.Sta_level], ['Tọa độ', fmt(p.Y, 4) + ', ' + fmt(p.X, 4)]], SRC.du_an + ' – TramTV_2 (đã chuyển mã TCVN3 → Unicode)')); }
  });

  // ---------- Công trình thủy lợi ĐBSCL ----------
  var CT_STYLE = {
    cong_lon: ['Cống lớn ngăn mặn, kiểm soát lũ – triều', '#d7191c', 15], cong_trieu: ['Cống ngăn triều', '#f46d43', 11],
    cong: ['Cống (OSM)', '#f46d43', 10], au: ['Âu thuyền, cửa âu', '#7b3294', 11], dap: ['Đập, hồ chứa', '#3f007d', 11],
    dap_tran: ['Đập tràn', '#807dba', 10], tram_bom: ['Trạm bơm', '#1a9850', 10], cong_nho: ['Cống trên đường giao thông (tên “Cống…”)', '#fdb863', 8]
  };
  function ctIcon(lo) { var s = CT_STYLE[lo] || CT_STYLE.cong, w = s[2];
    var inner = lo === 'cong_lon' ? '<div style="position:absolute;left:2px;right:2px;top:' + (w / 2 - 2) + 'px;height:3px;background:#fff"></div>' : '';
    return L.divIcon({className: '', html: '<div style="position:relative;width:' + w + 'px;height:' + w + 'px;background:' + s[1] + ';border:1.5px solid #222;box-sizing:border-box">' + inner + '</div>', iconSize: [w, w], iconAnchor: [w / 2, w / 2]}); }
  function ctLayer(filter) {
    var g = L.layerGroup();
    (D.cong_trinh.features || []).forEach(function (f) {
      var p = f.properties; if (!filter(p)) return;
      var ll = L.latLng(f.geometry.coordinates[1], f.geometry.coordinates[0]);
      var m = L.marker(ll, {pane: 'pts', icon: ctIcon(p.loai)}); m._cap = p.cap;
      m.bindTooltip(p.ten, p.cap <= 2 && p.ten.indexOf('chưa có tên') < 0 ? {permanent: true, direction: 'right', offset: [6, 0], className: 'lbl ct'} : {direction: 'top'});
      m.bindPopup(function () {
        return '<h4>' + esc(p.ten) + '</h4>' + table([
          ['Loại công trình', (CT_STYLE[p.loai] || ['–'])[0]], ['Tỉnh', p.tinh], ['Sông, kênh', p.song], ['Hệ thống / dự án', p.he_thong],
          ['Chức năng', p.chuc_nang], ['Thông tin', p.thong_tin], ['Mô tả (OSM)', p.mo_ta], ['Thẻ OSM', p.the_osm], ['Mã OSM', p.osm_id], ['Đường qua cống', p.duong],
          ['Độ tin cậy vị trí', p.vi_tri], ['Tọa độ', ll.lat.toFixed(5) + ', ' + ll.lng.toFixed(5)]
        ], p.nguon) + queryHtml(ll);
      });
      g.addLayer(m);
    });
    return g;
  }
  V.cong = ctLayer(function (p) { return p.cap <= 2; });
  V.cong_nho = ctLayer(function (p) { return p.cap === 3; });

  // Đập thủy điện lưu vực Mê Công
  V.dap_tn = L.layerGroup();
  (D.dap_thuong_nguon.features || []).forEach(function (f) {
    var p = f.properties, ll = L.latLng(f.geometry.coordinates[1], f.geometry.coordinates[0]);
    var s = p.cong_suat_MW >= 1000 ? 9 : p.cong_suat_MW >= 300 ? 7 : 5.5, col = p.dong_chinh ? '#b2182b' : '#e08214';
    var m = L.marker(ll, {pane: 'pts', icon: L.divIcon({className: '', html: '<div style="width:0;height:0;border-left:' + s + 'px solid transparent;border-right:' + s + 'px solid transparent;border-bottom:' + (s * 1.7).toFixed(0) + 'px solid ' + col + ';filter:drop-shadow(0 0 1px #000)"></div>', iconSize: [s * 2, s * 1.7], iconAnchor: [s, s]})});
    m._big = p.dong_chinh && p.cong_suat_MW >= 1000;
    m.bindTooltip(p.ten + ' (' + fmt(p.cong_suat_MW, 0) + ' MW)', {permanent: true, direction: 'right', offset: [6, 0], className: 'lbl dam'});
    m.bindPopup('<h4>' + esc(p.ten) + '</h4>' + table([['Tên quốc tế', p.ten_en], ['Quốc gia', p.quoc_gia], ['Sông', p.song], ['Công suất lắp máy', fmt(p.cong_suat_MW, 0) + ' MW'], ['Năm vận hành', p.nam_van_hanh], ['Vị trí', p.vi_tri + ' (' + p.nguon_vi_tri + ')'], ['Tọa độ', ll.lat.toFixed(4) + ', ' + ll.lng.toFixed(4)]], 'Vị trí: OpenStreetMap/Overture Maps; công suất, năm: MRC, Open Development Mekong, báo cáo của chủ đầu tư (giá trị tham khảo)'));
    V.dap_tn.addLayer(m);
  });

  // Trạm thủy văn chính dòng Mê Công (Tram_TV_MK_map.TAB)
  V.tram_mk = L.layerGroup();
  (D.tram_mekong.features || []).forEach(function (f) {
    var p = f.properties, ll = L.latLng(f.geometry.coordinates[1], f.geometry.coordinates[0]);
    var m = L.marker(ll, {pane: 'pts', icon: L.divIcon({className: '', html: '<div style="width:16px;height:16px;border-radius:50%;background:#08519c;border:2px solid #fff;box-shadow:0 0 0 1.5px #08519c"><div style="width:6px;height:6px;border-radius:50%;background:#fff;margin:5px"></div></div>', iconSize: [16, 16], iconAnchor: [8, 8]})});
    m.bindTooltip(p.ten, {permanent: true, direction: 'right', offset: [8, 0], className: 'lbl mk'});
    m.bindPopup('<h4>Trạm thủy văn ' + esc(p.ten) + '</h4>' + table([
      ['Tên trong tệp gốc (F1)', p.F1], ['Quốc gia', p.quoc_gia], ['Sông', p.song], ['Loại trạm', p.loai_tram], ['Mạng lưới', p.mang_luoi],
      ['Diện tích lưu vực', p.dt_luu_vuc_km2 ? fmt(p.dt_luu_vuc_km2, 0) + ' km²' : null], ['Thứ tự từ thượng nguồn', p.thu_tu + '/8'],
      ['Tọa độ hiển thị', ll.lat.toFixed(4) + ', ' + ll.lng.toFixed(4)], ['Ghi chú', p.ghi_chu]
    ], SRC.du_an + ' – Tram TV_MK_map.TAB; diện tích lưu vực theo MRC'));
    V.tram_mk.addLayer(m);
  });

  // Phân vùng tiêu (tiểu lưu vực mô hình NAM/RR11) Biển Hồ – Kratie
  var TV_STATUS = {
    'DAT_<=5%': ['Đạt: sai lệch diện tích ≤ 5%', '#1a9850'],
    'CHAP_NHAN_5_15%': ['Chấp nhận: sai lệch 5 – 15%', '#fdae61'],
    'CAN_RA_SOAT_>15%': ['Cần rà soát: sai lệch > 15%', '#d73027'],
    'MAT_NUOC': ['Mặt nước Biển Hồ (không tính NAM)', '#2c7fb8']
  };
  var TV_KV = {CAMPUCHIA_KRATIE: 'Campuchia – hạ lưu Kratie', BIEN_HO: 'Biển Hồ (Tonle Sap)'};
  V.tieuvung = L.geoJSON(D.tieu_vung || {features: []}, {
    renderer: canvasPolys,
    style: function (f) { var s = TV_STATUS[f.properties.TRANGTHAI] || ['', '#888']; return {color: '#3f007d', weight: 1.6, fillColor: s[1], fillOpacity: f.properties.TRANGTHAI === 'MAT_NUOC' ? 0.45 : 0.3}; },
    onEachFeature: function (f, l) {
      var p = f.properties, nuoc = p.TRANGTHAI === 'MAT_NUOC';
      l.bindTooltip((p.MA_GIS || '') + (nuoc ? '' : ' – ' + (p.NAME_RR11 || '')), {sticky: true});
      l.bindPopup(function () {
        var h = '<h4>' + (nuoc ? 'Biển Hồ (Tonle Sap) – mặt nước' : 'Tiểu lưu vực ' + esc(p.MA_GIS) + ' · ' + esc(p.NAME_RR11)) + '</h4>' + table([
          ['Mã GIS', p.MA_GIS], ['Tên trong mô hình RR11', nuoc ? null : p.NAME_RR11], ['Khu vực', TV_KV[p.KHU_VUC] || p.KHU_VUC],
          ['Diện tích GIS', fmt(p.AREA_GIS, 1) + ' km²'], ['Diện tích khai báo RR11', nuoc ? null : fmt(p.AREA_RR11, 1) + ' km²'],
          ['Sai lệch diện tích', nuoc ? null : fmt(p.SAISO_KM2, 1) + ' km² (' + fmt(p.SAISO_PCT, 1) + '%)'],
          ['Đánh giá', (TV_STATUS[p.TRANGTHAI] || [p.TRANGTHAI])[0]]
        ]);
        if (!nuoc) h += '<div style="margin-top:6px;border-top:1px solid #e3e6ea;padding-top:4px"><b style="font-size:11.5px">Thông số mô hình NAM (MIKE 11 RR)</b>' + table([
          ['U<sub>max</sub> – lượng trữ bề mặt tối đa', fmt(p.U_MAX, 1) + ' mm'], ['L<sub>max</sub> – lượng trữ tầng rễ cây tối đa', fmt(p.L_MAX, 0) + ' mm'],
          ['CQOF – hệ số dòng chảy mặt', fmt(p.CQOF, 2)], ['CKIF – hằng số thời gian dòng sát mặt', fmt(p.CKIF, 0) + ' giờ'],
          ['CK1,2 – hằng số thời gian diễn toán', fmt(p.CK1, 0) + ' / ' + fmt(p.CK2, 0) + ' giờ'], ['TOF – ngưỡng dòng chảy mặt', fmt(p.TOF, 2)],
          ['TIF – ngưỡng dòng sát mặt', fmt(p.TIF, 2)], ['TG – ngưỡng bổ cập nước ngầm', fmt(p.TG, 2)], ['CKBF – hằng số thời gian dòng ngầm', fmt(p.CKBF, 0) + ' giờ']
        ]) + '</div>';
        return h + '<div class="src">Nguồn: ' + SRC.du_an + ' – TieuVung_BienHo_Kratie_HOAN_CHINH_v5_UTM48N.shp (chuyển UTM 48N → WGS 84, đơn giản hóa 40 m)</div>';
      }, {maxWidth: 380});
    }
  });
  var tvLabels = L.layerGroup();
  V.tieuvung.eachLayer(function (l) {
    var p = l.feature.properties, c;
    try { c = l.getCenter(); } catch (e) { c = l.getBounds().getCenter(); }
    var t = p.TRANGTHAI === 'MAT_NUOC' ? 'Biển Hồ' : p.MA_GIS + '<br><small>' + p.NAME_RR11 + '</small>';
    L.marker(c, {interactive: false, pane: 'pts', icon: L.divIcon({className: 'lbl tv', html: '<span>' + t + '</span>', iconSize: [120, 28], iconAnchor: [60, 14]})}).addTo(tvLabels);
  });
  V.tieuvung_group = L.layerGroup([V.tieuvung, tvLabels]);

  // Tiêu vùng ĐBSCL: 120 tiểu vùng phân theo nhóm ngọt (N) – lợ (L) – mặn (M)
  var TV120_COL = {N1: '#c6dbef', N2: '#6baed6', N3: '#2171b5', N4: '#08306b', L1: '#d9f0a3', L2: '#addd8e', L3: '#78c679', L4: '#31a354', L5: '#006837', M1: '#fdd0a2', M2: '#fd8d3c', M3: '#d94801'};
  var TV120_LOAI = {N: 'Vùng ngọt', L: 'Vùng lợ (chuyển tiếp)', M: 'Vùng mặn'};
  V.tv120 = L.geoJSON(D.tieu_vung_120 || {features: []}, {
    renderer: canvasPolys,
    style: function (f) { return {color: '#333', weight: 0.8, fillColor: TV120_COL[f.properties.nhom] || '#ccc', fillOpacity: 0.55}; },
    onEachFeature: function (f, l) {
      var p = f.properties;
      l.bindTooltip(esc(p.ten) + ' · nhóm ' + esc(p.nhom), {sticky: true});
      l.bindPopup(function () {
        return '<h4>' + esc(p.ten) + '</h4>' + table([
          ['Mã tiểu vùng', p.ma], ['Nhóm', p.nhom], ['Loại vùng', p.loai], ['Tỷ lệ nhóm', p.tyle_nhom !== null && p.tyle_nhom !== undefined ? p.tyle_nhom + '%' : null],
          ['Diện tích', fmt(p.dt_km2, 1) + ' km²'], ['Tỉnh (trước sáp nhập)', p.tinh_cu], ['Tỉnh (sau sáp nhập 2025)', p.tinh_moi]
        ], SRC.du_an + ' – PhanVung_120/TieuVung_120_UTM48N.shp (chuyển UTM 48N → WGS 84, đơn giản hóa 25 m)') + queryHtml(l.getBounds().getCenter());
      }, {maxWidth: 360});
      l.on('mouseover', function () { l.setStyle({weight: 2.2, color: '#000'}); });
      l.on('mouseout', function () { V.tv120.resetStyle(l); });
    }
  });
  var tv120Labels = L.layerGroup();
  (D.tieu_vung_120 ? D.tieu_vung_120.features : []).forEach(function (f) {
    var p = f.properties; if (p.lbl_lat === null || p.lbl_lon === null) return;
    L.marker([p.lbl_lat, p.lbl_lon], {interactive: false, pane: 'pts', icon: L.divIcon({className: 'lbl tv120', html: '<span>' + p.ma + '</span>', iconSize: [30, 14], iconAnchor: [15, 7]})}).addTo(tv120Labels);
  });
  V.tv120_group = L.layerGroup([V.tv120, tv120Labels]);
  var tv120Legend = {}; ['N1', 'N2', 'N3', 'N4', 'L1', 'L2', 'L3', 'L4', 'L5', 'M1', 'M2', 'M3'].forEach(function (k) { tv120Legend[k] = [k + ' – ' + TV120_LOAI[k[0]], TV120_COL[k]]; });

  // Tiêu vùng Đồng Nai (11 tiểu vùng DN_01 – DN_11, chưa có thông số RR11)
  var TV2_COL = ['#8dd3c7', '#ffffb3', '#bebada', '#fb8072', '#80b1d3', '#fdb462', '#b3de69', '#fccde5', '#bc80bd', '#ccebc5', '#ffed6f'];
  var tv2Col = function (p) { var n = parseInt(String(p.MA_GIS).replace(/\D/g, ''), 10) || 1; return TV2_COL[(n - 1) % TV2_COL.length]; };
  V.tv_dbscl = L.geoJSON(D.tieu_vung_dongnai || {features: []}, {
    renderer: canvasPolys,
    style: function (f) { return {color: '#00441b', weight: 1.6, fillColor: tv2Col(f.properties), fillOpacity: 0.4}; },
    onEachFeature: function (f, l) {
      var p = f.properties, coRR = p.TRANGTHAI !== 'CHUA_CO_RR11';
      l.bindTooltip('Tiêu vùng ' + (p.MA_GIS || ''), {sticky: true});
      l.bindPopup(function () {
        var h = '<h4>Tiêu vùng ' + esc(p.MA_GIS) + '</h4>' + table([
          ['Mã GIS', p.MA_GIS], ['Tên trong mô hình RR11', p.NAME_RR11], ['Khu vực (mã gốc)', p.KHU_VUC], ['Diện tích GIS', fmt(p.AREA_GIS, 1) + ' km²'],
          ['Diện tích khai báo RR11', coRR ? fmt(p.AREA_RR11, 1) + ' km²' : null], ['Sai lệch diện tích', coRR ? fmt(p.SAISO_KM2, 1) + ' km² (' + fmt(p.SAISO_PCT, 1) + '%)' : null],
          ['Trạng thái', coRR ? (TV_STATUS[p.TRANGTHAI] || [p.TRANGTHAI])[0] : 'Chưa có thông số mô hình RR11']
        ]);
        if (coRR) h += table([['U<sub>max</sub>', fmt(p.U_MAX, 1) + ' mm'], ['L<sub>max</sub>', fmt(p.L_MAX, 0) + ' mm'], ['CQOF', fmt(p.CQOF, 2)], ['CKIF', fmt(p.CKIF, 0) + ' giờ'], ['CK1,2', fmt(p.CK1, 0) + ' / ' + fmt(p.CK2, 0) + ' giờ'], ['TOF / TIF / TG', fmt(p.TOF, 2) + ' / ' + fmt(p.TIF, 2) + ' / ' + fmt(p.TG, 2)], ['CKBF', fmt(p.CKBF, 0) + ' giờ']]);
        return h + '<div class="src">Nguồn: ' + SRC.du_an + ' – TieuVung_DongNai_11TV_HOAN_CHINH_v5_UTM48N.shp (chuyển UTM 48N → WGS 84)</div>';
      }, {maxWidth: 360});
    }
  });
  var tv2Labels = L.layerGroup();
  V.tv_dbscl.eachLayer(function (l) {
    var c; try { c = l.getCenter(); } catch (e) { c = l.getBounds().getCenter(); }
    L.marker(c, {interactive: false, pane: 'pts', icon: L.divIcon({className: 'lbl tv2', html: '<span>' + esc(l.feature.properties.MA_GIS) + '</span>', iconSize: [80, 16], iconAnchor: [40, 8]})}).addTo(tv2Labels);
  });
  V.tv_dbscl_group = L.layerGroup([V.tv_dbscl, tv2Labels]);
  var tv2Legend = {}; (D.tieu_vung_dongnai ? D.tieu_vung_dongnai.features : []).forEach(function (f, i) { tv2Legend[i] = [f.properties.MA_GIS + ' (' + fmt(f.properties.AREA_GIS, 0) + ' km²)', tv2Col(f.properties)]; });

  // Giao thông
  var roadStyle = {'Cao tốc': {color: '#67000d', weight: 4.2}, 'Quốc lộ': {color: '#ef3b2c', weight: 2.4}, 'Đường tỉnh / trục chính': {color: '#f0a32f', weight: 1.6}};
  V.gt = L.geoJSON(D.giao_thong, {renderer: canvasLines,
    style: function (f) { var s = roadStyle[f.properties.cap] || {color: '#999', weight: 1}; return {color: s.color, weight: s.weight, opacity: 0.95}; },
    onEachFeature: function (f, l) { var p = f.properties; var t = [p.so_hieu, p.ten].filter(Boolean).join(' – ') || p.cap;
      l.bindTooltip(t, {sticky: true}); l.bindPopup('<h4>' + esc(t) + '</h4>' + table([['Cấp đường', p.cap], ['Tên', p.ten], ['Số hiệu', p.so_hieu]], SRC.overture)); }});

  // Địa danh
  V.dothi = L.layerGroup();
  (D.dia_danh_dothi.features || []).forEach(function (f) {
    var p = f.properties, ll = L.latLng(f.geometry.coordinates[1], f.geometry.coordinates[0]); var big = p.loai.indexOf('Thành phố') === 0;
    var m = L.circleMarker(ll, {pane: 'pts', radius: big ? 4.5 : 3, color: '#222', weight: 1, fillColor: big ? '#222' : '#fff', fillOpacity: 1});
    m.bindTooltip(p.ten, {permanent: true, direction: 'right', className: 'lbl ' + (big ? 'city' : 'town'), offset: [4, 0]});
    m.bindPopup('<h4>' + esc(p.ten) + '</h4>' + table([['Loại', p.loai], ['Dân số (OSM)', p.population ? fmt(p.population, 0) : null]], SRC.overture) + queryHtml(ll));
    m._big = big; V.dothi.addLayer(m);
  });
  V.nui = L.layerGroup();
  (D.nui.features || []).forEach(function (f) {
    var p = f.properties, ll = L.latLng(f.geometry.coordinates[1], f.geometry.coordinates[0]);
    var m = L.marker(ll, {pane: 'pts', icon: L.divIcon({className: '', html: '<div style="width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-bottom:9px solid #7a4a1a"></div>', iconSize: [10, 9], iconAnchor: [5, 6]})});
    m.bindTooltip(p.ten + (p.do_cao ? ' (' + fmt(p.do_cao, 0) + ' m)' : ''), {permanent: true, direction: 'right', className: 'lbl peak', offset: [3, 0]});
    m._h = p.do_cao || 0; V.nui.addLayer(m);
  });
  V.baoton = L.geoJSON(D.bao_ton, {renderer: canvasPolys, style: {color: '#1a9850', weight: 1.5, fillColor: '#66bd63', fillOpacity: 0.35},
    onEachFeature: function (f, l) { l.bindTooltip(f.properties.ten, {sticky: true}); l.bindPopup('<h4>' + esc(f.properties.ten) + '</h4>' + table([['Loại', f.properties.loai]], SRC.overture)); }});

  // Ẩn nhãn theo mức zoom
  function updateLabels() {
    var z = map.getZoom();
    V.dothi.eachLayer(function (m) { var show = m._big ? z >= 8 : z >= 10; var t = m.getTooltip(); if (t) { if (show) m.openTooltip(); else m.closeTooltip(); } });
    V.nui.eachLayer(function (m) { var show = z >= 12 || (z >= 10 && m._h >= 200); if (show) m.openTooltip(); else m.closeTooltip(); });
    placeLineLabels(riverLabels); placeLineLabels(kenhLabels);
    V.cong.eachLayer(function (m) { if (m.getTooltip()) { if (z >= (m._cap === 1 ? 10 : 12)) m.openTooltip(); else m.closeTooltip(); } });
    V.dap_tn.eachLayer(function (m) { if (z >= 7 || m._big) m.openTooltip(); else m.closeTooltip(); });
    V.tram_mk.eachLayer(function (m) { if (z >= 5) m.openTooltip(); else m.closeTooltip(); });
    tvLabels.eachLayer(function (m) { var el = m.getElement(); if (el) el.style.display = z >= 7 ? '' : 'none'; });
    tv2Labels.eachLayer(function (m) { var el = m.getElement(); if (el) el.style.display = z >= 7 ? '' : 'none'; });
    tv120Labels.eachLayer(function (m) { var el = m.getElement(); if (el) el.style.display = z >= 9 ? '' : 'none'; });
  }
  map.on('zoomend viewreset', updateLabels);

  // ---------- Danh mục lớp ----------
  var VECTORS = [
    {id: 'vung', group: 'rg', name: 'Vùng nghiên cứu: TGLX và ĐTM', layer: V.vung_group, on: true, src: 'Dựng theo định nghĩa địa lý – thủy văn (xem thuyết minh)', legend: {type: 'lines', title: 'Vùng nghiên cứu', items: [['Tứ giác Long Xuyên', '#b2182b', 'dashed'], ['Đồng Tháp Mười', '#7b3294', 'dashed']]}},
    {id: 'tinh', group: 'rg', name: 'Ranh giới tỉnh (sau sáp nhập 2025)', layer: V.tinh, on: true, src: SRC.du_an + ' – HanhChinh_Tinh', legend: {type: 'lines', title: 'Hành chính', items: [['Ranh giới tỉnh', '#444']]}},
    {id: 'xa', group: 'rg', name: 'Ranh giới xã/phường (564 đơn vị)', layer: V.xa, on: false, src: SRC.du_an + ' – RanhGioiXa', legend: {type: 'lines', title: 'Hành chính', items: [['Ranh giới xã/phường', '#8a8f96']]}},
    {id: 'luuvuc', group: 'rg', name: 'Lưu vực HydroBASINS cấp 6', layer: V.luuvuc, on: false, src: SRC.du_an + ' – LuuVuc_chinh', legend: {type: 'lines', title: 'Lưu vực', items: [['Ranh giới lưu vực', '#1b7837', 'dashed']]}},
    {id: 'song', group: 'tv', name: 'Mạng lưới sông chính (249 đoạn)', layer: V.song_group, on: true, src: SRC.du_an + ' – MangLuoiSong', legend: {type: 'lines', title: 'Sông, kênh', items: [['Sông chính (dữ liệu dự án)', '#1f78b4']]}},
    {id: 'kenh', group: 'tv', name: 'Kênh, rạch có tên toàn ĐBSCL (OSM, có nhãn)', layer: V.kenh_group, on: false, src: SRC.overture, legend: {type: 'lines', title: 'Sông, kênh', items: [['Kênh (OSM)', '#41b6c4'], ['Sông, rạch (OSM)', '#2c7fb8']]}},
    {id: 'tram', group: 'tv', name: 'Trạm KTTV và mặn (193 trạm)', layer: V.tram, on: true, src: SRC.du_an + ' – TramTV', legend: {type: 'points', title: 'Trạm quan trắc (theo mạng lưới)', items: [['HYCOS', '#d7301f'], ['WB4', '#2171b5'], ['WB5', '#238b45'], ['Hải văn – xâm nhập mặn (HHXX)', '#6a51a3']]}},
    {id: 'tram2', group: 'tv', name: 'Trạm thủy văn cấp I – III (31 trạm)', layer: V.tram2, on: false, src: SRC.du_an + ' – TramTV_2', legend: {type: 'html', title: 'Trạm thủy văn theo cấp', html: '<div class="row"><span style="width:12px;height:12px;background:#ffd400;border:1.5px solid #222;transform:rotate(45deg);display:inline-block"></span> Cấp I (lớn) → cấp III (nhỏ)</div>'}},
    {id: 'tram_mk', group: 'mk', name: 'Trạm thủy văn chính dòng Mê Công (8 trạm)', layer: V.tram_mk, on: true, src: SRC.du_an + ' – Tram TV_MK_map.TAB', legend: {type: 'html', title: 'Trạm thủy văn dòng chính Mê Công', html: '<div class="row"><span style="width:12px;height:12px;border-radius:50%;background:#08519c;border:2px solid #fff;box-shadow:0 0 0 1.5px #08519c;display:inline-block"></span> Trạm MRC (mực nước, lưu lượng)</div>'}},
    {id: 'dap_tn', group: 'mk', name: 'Đập thủy điện lưu vực Mê Công (22 đập)', layer: V.dap_tn, on: false, src: 'OpenStreetMap / Overture Maps; MRC', legend: {type: 'html', title: 'Đập thủy điện lưu vực Mê Công', html: '<div class="row"><span style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-bottom:10px solid #b2182b;display:inline-block"></span> Dòng chính (Lan Thương – Mê Công)</div><div class="row"><span style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-bottom:10px solid #e08214;display:inline-block"></span> Sông nhánh</div><div class="note">Kích thước theo công suất: &lt; 300, 300 – 1.000, ≥ 1.000 MW</div>'}},
    {id: 'tv120', group: 'pvt', name: 'Tiêu vùng ĐBSCL (120 tiểu vùng: ngọt – lợ – mặn)', layer: V.tv120_group, on: false, src: SRC.du_an + ' – PhanVung_120/TieuVung_120_UTM48N', legend: {type: 'classes', title: 'Tiêu vùng ĐBSCL theo nhóm', classes: tv120Legend, note: 'Số trên bản đồ là mã tiểu vùng (1 – 120), hiện từ zoom 9. Bấm vào tiểu vùng để xem tỉnh, diện tích và giá trị raster.'}},
    {id: 'tv_dongnai', group: 'pvt', name: 'Tiêu vùng Đồng Nai (11 tiểu vùng DN_01 – DN_11)', layer: V.tv_dbscl_group, on: false, src: SRC.du_an + ' – TieuVung_DongNai_11TV_HOAN_CHINH_v5 (UTM 48N)', legend: {type: 'classes', title: 'Tiêu vùng Đồng Nai', classes: tv2Legend, note: 'Các tiểu vùng chưa có thông số mô hình RR11 (NAM). Bấm vào vùng để xem diện tích.'}},
    {id: 'tieuvung', group: 'pvt', name: 'Phân vùng tiêu – tiểu lưu vực NAM Biển Hồ – Kratie (17 vùng)', layer: V.tieuvung_group, on: false, src: SRC.du_an + ' – TieuVung_BienHo_Kratie_HOAN_CHINH_v5 (UTM 48N)', legend: {type: 'classes', title: 'Phân vùng tiêu Biển Hồ – Kratie (so sánh diện tích GIS với RR11)', classes: TV_STATUS, note: 'Viền tím: ranh tiểu lưu vực. Bấm vào vùng để xem thông số NAM. Sai lệch = (diện tích GIS − diện tích RR11) / diện tích RR11.'}},
    {id: 'cong', group: 'ct', name: 'Cống lớn, cống ngăn mặn – ngăn triều, âu thuyền, đập', layer: V.cong, on: true, src: 'Danh mục tổng hợp + OpenStreetMap (Overpass, 02/12/2026)', legend: {type: 'html', title: 'Công trình thủy lợi', html: Object.keys(CT_STYLE).filter(function (k) { return k !== 'cong_nho'; }).map(function (k) { return '<div class="row"><span style="width:10px;height:10px;background:' + CT_STYLE[k][1] + ';border:1.5px solid #222;display:inline-block"></span> ' + CT_STYLE[k][0] + '</div>'; }).join('') + '<div class="note">Vị trí ghi “gần đúng” là suy ra từ hợp lưu sông, cần đối chiếu hồ sơ công trình.</div>'}},
    {id: 'cong_nho', group: 'ct', name: 'Cống nhỏ trên đường giao thông (OSM)', layer: V.cong_nho, on: false, src: SRC.overture, legend: {type: 'html', title: 'Công trình thủy lợi', html: '<div class="row"><span style="width:9px;height:9px;background:#fdb863;border:1.5px solid #222;display:inline-block"></span> Cống trên đường giao thông</div>'}},
    {id: 'gt', group: 'gt', name: 'Giao thông: cao tốc, quốc lộ, đường tỉnh', layer: V.gt, on: true, src: SRC.overture, legend: {type: 'lines', title: 'Giao thông', items: [['Cao tốc', '#67000d'], ['Quốc lộ', '#ef3b2c'], ['Đường tỉnh, trục chính', '#f0a32f']]}},
    {id: 'dothi', group: 'gt', name: 'Đô thị, thị trấn', layer: V.dothi, on: true, src: SRC.overture, legend: {type: 'points', title: 'Địa danh', items: [['Thành phố, đô thị lớn', '#222'], ['Thị trấn, thị tứ', '#fff']]}},
    {id: 'nui', group: 'gt', name: 'Núi (Thất Sơn, Hà Tiên, Hòn Đất…)', layer: V.nui, on: true, src: SRC.overture, legend: {type: 'html', title: 'Địa hình', html: '<div class="row"><span style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-bottom:10px solid #7a4a1a;display:inline-block"></span> Đỉnh núi (độ cao m, theo OSM)</div>'}},
    {id: 'baoton', group: 'gt', name: 'Vườn quốc gia, khu bảo tồn', layer: V.baoton, on: false, src: SRC.overture, legend: {type: 'classes', title: 'Bảo tồn', classes: {1: ['Vườn quốc gia, khu bảo tồn', '#66bd63']}}}
  ];

  var ACTIVE = {};
  function renderLayerPanel() {
    var host = document.getElementById('layers');
    var h = '<div class="grp"><h4>Bản đồ nền</h4><div class="items base">';
    Object.keys(BASES).forEach(function (k, i) { h += '<label><input type="radio" name="base" value="' + k + '"' + (BASES[k] === currentBase ? ' checked' : '') + '>' + k + '</label>'; });
    h += '</div></div>';
    GROUPS.forEach(function (g) {
      var items = VECTORS.filter(function (v) { return v.group === g.id; }).map(function (v) { return {kind: 'v', c: v}; })
        .concat(RASTERS.filter(function (r) { return r.group === g.id; }).map(function (r) { return {kind: 'r', c: r}; }));
      if (!items.length) return;
      h += '<div class="grp' + (g.id === 'tp' || g.id === 'dh' ? '' : '') + '"><h4>' + g.name + ' <span class="cnt">' + items.length + '</span></h4><div class="items">';
      items.forEach(function (it) {
        var c = it.c, id = it.kind + ':' + c.id;
        h += '<div class="it"><label><input type="checkbox" data-id="' + id + '"' + (c.on ? ' checked' : '') + '><span>' + c.name + '</span></label>';
        if (it.kind === 'r') h += '<div><input type="range" min="0" max="100" value="' + Math.round(c.opacity * 100) + '" data-op="' + c.id + '"> <span class="op">độ đậm</span></div>';
        h += '<div class="src">' + c.src + '</div></div>';
      });
      h += '</div></div>';
    });
    host.innerHTML = h;
    host.querySelectorAll('.grp>h4').forEach(function (e) { e.onclick = function () { e.parentNode.classList.toggle('closed'); }; });
    host.querySelectorAll('input[name=base]').forEach(function (e) { e.onchange = function () { map.removeLayer(currentBase); currentBase = BASES[e.value].addTo(map); }; });
    host.querySelectorAll('input[type=checkbox]').forEach(function (e) { e.onchange = function () { toggle(e.dataset.id, e.checked); }; });
    host.querySelectorAll('input[type=range]').forEach(function (e) { e.oninput = function () { R[e.dataset.op].setOpacity(e.value / 100); }; });
  }
  function toggle(id, on) {
    var p = id.split(':'), c, lay;
    if (p[0] === 'v') { c = VECTORS.filter(function (v) { return v.id === p[1]; })[0]; lay = c.layer; }
    else { c = RASTERS.filter(function (r) { return r.id === p[1]; })[0]; lay = R[c.id]; }
    if (on) { lay.addTo(map); ACTIVE[id] = c; } else { map.removeLayer(lay); delete ACTIVE[id]; }
    if (p[0] === 'v') setTimeout(updateLabels, 0);
    renderLegend();
  }
  function legendHtml(lg) {
    var h = '<div class="lg"><b>' + lg.title + '</b>';
    if (lg.type === 'classes') Object.keys(lg.classes).forEach(function (k) { h += '<div class="row"><span class="sw" style="background:' + lg.classes[k][1] + '"></span>' + lg.classes[k][0] + '</div>'; });
    if (lg.type === 'steps') lg.steps.forEach(function (s) { h += '<div class="row"><span class="sw" style="background:' + s[1] + '"></span>' + s[0] + ' m</div>'; });
    if (lg.type === 'ramp') { h += '<div class="bar" style="background:' + lg.css + '"></div><div class="ticks">' + lg.ticks.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</div>'; }
    if (lg.type === 'lines') lg.items.forEach(function (s) { h += '<div class="row"><span class="ln" style="border-top-color:' + s[1] + ';border-top-style:' + (s[2] || 'solid') + '"></span>' + s[0] + '</div>'; });
    if (lg.type === 'points') lg.items.forEach(function (s) { h += '<div class="row"><span class="pt" style="background:' + s[1] + '"></span>' + s[0] + '</div>'; });
    if (lg.type === 'html') h += lg.html;
    if (lg.note) h += '<div class="note">' + lg.note + '</div>';
    return h + '</div>';
  }
  function renderLegend() {
    var seen = {}, h = '';
    // raster trước (theo thứ tự bật), rồi vector
    Object.keys(ACTIVE).sort(function (a, b) { return a[0] === b[0] ? 0 : a[0] === 'r' ? -1 : 1; }).forEach(function (k) {
      var lg = ACTIVE[k].legend; if (!lg) return;
      var key = lg.title + (lg.items ? JSON.stringify(lg.items) : '');
      if (seen[key]) return; seen[key] = 1; h += legendHtml(lg);
    });
    document.getElementById('legendBody').innerHTML = h || '<i>Chưa bật lớp nào.</i>';
  }

  // ---------- Thống kê vùng ----------
  function bars(obj, labels, total) {
    var h = '<table class="st">';
    Object.keys(labels).forEach(function (k) {
      var v = obj[k] || 0; if (!v) return; var pct = 100 * v / total;
      h += '<tr><td><span class="sw" style="display:inline-block;width:10px;height:10px;background:' + labels[k][1] + ';margin-right:4px"></span>' + labels[k][0] + '</td><td class="n">' + fmt(v, 0) + '</td><td class="n">' + fmt(pct, 1) + '%</td></tr>';
    });
    return h + '</table>';
  }
  function regionStats(ma) {
    var s = (D.thong_ke || {})[ma]; if (!s) return '';
    var t = s.dien_tich_km2;
    var h = '<div><b>Diện tích tính toán:</b> ' + fmt(t, 0) + ' km²</div>';
    h += '<h5 style="margin:6px 0 2px">Phân cấp địa hình (km²)</h5>' + bars(s.dia_hinh, DEM_CLASSES, t);
    h += '<h5 style="margin:6px 0 2px">Thảm phủ 2021 – ESA WorldCover (km²)</h5>' + bars(s.wc2021, WC_CLASSES, t);
    h += '<h5 style="margin:6px 0 2px">Diện tích ngập mùa lũ (≥ 50% số ảnh, trừ sông kênh)</h5><table class="st"><tr><th>Năm</th><th class="n">Ngập km²</th><th class="n">% vùng</th><th class="n">Thiếu ảnh km²</th></tr>';
    Object.keys(s.lu).forEach(function (y) { var r = s.lu[y]; h += '<tr><td>' + y + '</td><td class="n">' + fmt(r.ngap_km2, 0) + '</td><td class="n">' + fmt(100 * r.ngap_km2 / t, 1) + '</td><td class="n">' + fmt(r.thieu_quan_trac_km2, 0) + '</td></tr>'; });
    h += '</table><div class="note" style="font-size:10.5px;color:#5b6876">Năm có diện tích “thiếu ảnh” lớn (2022, 2025) bị mây che nhiều, diện tích ngập bị đánh giá thấp.</div>';
    h += '<h5 style="margin:6px 0 2px">Vùng ngập tiềm năng (km²)</h5>' + bars(s.tiem_nang, POT_CLASSES, t);
    return h;
  }
  function regionPopup(p) {
    return '<h4>' + esc(p.ten) + '</h4><div style="font-size:12px;margin-bottom:4px">' + esc(p.dinh_nghia) + '</div>' + regionStats(p.ma) + '<div class="src" style="font-size:10.5px;color:#5b6876;margin-top:4px">' + esc(p.nguon) + '</div>';
  }
  (function () {
    var h = '';
    (D.vung_nghien_cuu.features || []).forEach(function (f) {
      var p = f.properties;
      h += '<div class="rg"><h5 style="color:' + regionColor[p.ma] + '">' + p.ten + '</h5><details><summary>Thống kê vùng</summary>' + regionStats(p.ma) + '</details>' +
        '<a href="#" data-zoom="' + p.ma + '">Phóng tới vùng</a></div>';
    });
    var box = document.getElementById('regionBox'); box.innerHTML = '<div class="grp"><h4>Thống kê vùng nghiên cứu</h4><div class="items">' + h + '</div></div>';
    box.querySelectorAll('a[data-zoom]').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); V.vung.eachLayer(function (l) { if (l.feature.properties.ma === a.dataset.zoom) map.fitBounds(l.getBounds()); }); }; });
  })();

  // ---------- Truy vấn giá trị raster tại điểm ----------
  var G = D.grid, GA = {};
  if (G) {
    Object.keys(G.b64).forEach(function (k) {
      var bin = atob(G.b64[k]), n = bin.length, u8 = new Uint8Array(n);
      for (var i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
      GA[k] = G.meta.dtype[k] === 'int16' ? new Int16Array(u8.buffer) : u8;
    });
  }
  function gval(k, ll) {
    if (!G || !GA[k]) return null; var m = G.meta;
    var c = Math.floor((ll.lng - m.x0) / m.res), r = Math.floor((m.y1 - ll.lat) / m.res);
    if (c < 0 || r < 0 || c >= m.w || r >= m.h) return null; return GA[k][r * m.w + c];
  }
  function queryHtml(ll) {
    var z = gval('dem_dm', ll); if (z === null) return '';
    var rows = [];
    rows.push(['Cao độ TB ô ~300 m', z === -32768 ? '–' : fmt(z / 10, 1) + ' m']);
    var w0 = gval('wc2020', ll), w1 = gval('wc2021', ll);
    rows.push(['Thảm phủ 2020 / 2021', (WC_CLASSES[w0] ? WC_CLASSES[w0][0] : '–') + ' / ' + (WC_CLASSES[w1] ? WC_CLASSES[w1][0] : '–')]);
    var o = gval('gsw_occ', ll); rows.push(['Tần suất có nước 1984–2021', o === 255 || o === null ? '–' : o + '%']);
    var fl = ['2018', '2022', '2024', '2025', '2026'].map(function (y) { var v = gval('lu' + y, ll); return y + ': ' + (v === 255 || v === null ? 'thiếu ảnh' : v + '%'); });
    rows.push(['Tỷ lệ ảnh có nước mùa lũ', fl.join('<br>')]);
    var p = gval('pot', ll); rows.push(['Vùng ngập tiềm năng', POT_CLASSES[p] ? POT_CLASSES[p][0] : 'Không thuộc vùng ngập']);
    return '<div style="margin-top:6px;border-top:1px solid #e3e6ea;padding-top:4px"><b style="font-size:11.5px">Giá trị raster tại vị trí</b>' + table(rows) + '</div>';
  }
  map.on('click', function (e) {
    var h = queryHtml(e.latlng); if (!h) return;
    L.popup({maxWidth: 360}).setLatLng(e.latlng).setContent('<h4>Điểm ' + e.latlng.lat.toFixed(5) + ', ' + e.latlng.lng.toFixed(5) + '</h4>' + h.replace('margin-top:6px;border-top:1px solid #e3e6ea;padding-top:4px', '')).openOn(map);
  });
  map.on('mousemove', function (e) {
    var z = gval('dem_dm', e.latlng);
    document.getElementById('coords').innerHTML = 'Vĩ độ ' + e.latlng.lat.toFixed(5) + '° · Kinh độ ' + e.latlng.lng.toFixed(5) + '°' + (z !== null && z !== -32768 ? ' · Cao độ ≈ ' + fmt(z / 10, 1) + ' m' : '');
  });

  // ---------- Tìm kiếm ----------
  var IDX = [];
  function addIdx(fc, nameKey, kind, sub) {
    (fc.features || []).forEach(function (f) { var n = f.properties[nameKey]; if (!n) return; IDX.push({n: n, s: (n + '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(), k: kind, sub: sub ? sub(f.properties) : '', f: f}); });
  }
  addIdx(D.xa, 'TenXa', 'Xã/phường', function (p) { return p.TenTinh; });
  addIdx(D.tram_kttv, 'station_na', 'Trạm', function (p) { return p.project_na; });
  addIdx(D.tram_tv_cap, 'Station', 'Trạm TV', function (p) { return 'cấp ' + p.Sta_level; });
  addIdx(D.song_chinh, 'TENSONG', 'Sông/kênh');
  addIdx(D.kenh_osm, 'ten', 'Kênh (OSM)');
  addIdx(D.dia_danh_dothi, 'ten', 'Đô thị');
  addIdx(D.nui, 'ten', 'Núi');
  addIdx(D.cong_trinh, 'ten', 'Công trình', function (p) { return p.tinh || ''; });
  addIdx(D.dap_thuong_nguon, 'ten', 'Đập thủy điện', function (p) { return p.quoc_gia; });
  addIdx(D.tram_mekong, 'ten', 'Trạm Mê Công', function (p) { return p.quoc_gia; });
  if (D.tieu_vung_dongnai) addIdx(D.tieu_vung_dongnai, 'MA_GIS', 'Tiêu vùng Đồng Nai');
  if (D.tieu_vung_120) addIdx(D.tieu_vung_120, 'ten', 'Tiêu vùng ĐBSCL', function (p) { return 'nhóm ' + p.nhom + ' · ' + (p.tinh_moi || ''); });
  if (D.tieu_vung) { addIdx(D.tieu_vung, 'MA_GIS', 'Vùng tiêu', function (p) { return p.NAME_RR11; }); addIdx(D.tieu_vung, 'NAME_RR11', 'Vùng tiêu', function (p) { return p.MA_GIS; }); }
  var qi = document.getElementById('q'), qr = document.getElementById('qres'), hl = null;
  qi.oninput = function () {
    var t = qi.value.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').toLowerCase().trim();
    if (t.length < 2) { qr.innerHTML = ''; return; }
    var res = IDX.filter(function (x) { return x.s.indexOf(t) >= 0; }).slice(0, 25);
    qr.innerHTML = res.map(function (x, i) { return '<li data-i="' + IDX.indexOf(x) + '">' + esc(x.n) + ' <small>· ' + x.k + (x.sub ? ' · ' + esc(x.sub) : '') + '</small></li>'; }).join('');
    qr.querySelectorAll('li').forEach(function (li) { li.onclick = function () {
      var x = IDX[+li.dataset.i]; var g = L.geoJSON(x.f); var b = g.getBounds();
      if (hl) map.removeLayer(hl);
      hl = L.geoJSON(x.f, {style: {color: '#ff00aa', weight: 3, fill: false}, pointToLayer: function (f, ll) { return L.circleMarker(ll, {radius: 12, color: '#ff00aa', weight: 3, fill: false}); }}).addTo(map);
      if (b.getNorthEast().equals(b.getSouthWest())) map.setView(b.getCenter(), 13); else map.fitBounds(b, {maxZoom: 14});
      qr.innerHTML = ''; qi.value = x.n;
    }; });
  };

  // ---------- Thuyết minh ----------
  var modal = document.getElementById('modal');
  document.getElementById('btnInfo').onclick = function () { modal.classList.remove('hidden'); document.getElementById('modalBody').innerHTML = document.getElementById('aboutTpl') ? document.getElementById('aboutTpl').innerHTML : ABOUT; };
  modal.querySelector('.close').onclick = function () { modal.classList.add('hidden'); };
  modal.onclick = function (e) { if (e.target === modal) modal.classList.add('hidden'); };
  document.getElementById('btnMK').onclick = function () { map.fitBounds([[10.3, 99.5], [26, 108.2]]); };
  document.getElementById('btnVN').onclick = function () { map.fitBounds([[8.5, 104.4], [11.3, 106.9]]); };
  document.getElementById('btnVung').onclick = function () { map.fitBounds(BOUNDS); };
  document.getElementById('btnPanel').onclick = function () { document.getElementById('panel').classList.toggle('hide'); setTimeout(function () { map.invalidateSize(); }, 50); };

  var ABOUT = window.ABOUT_HTML || '';

  // ---------- Khởi tạo ----------
  renderLayerPanel();
  VECTORS.forEach(function (v) { if (v.on) { v.layer.addTo(map); ACTIVE['v:' + v.id] = v; } });
  RASTERS.forEach(function (r) { if (r.on) { R[r.id].addTo(map); ACTIVE['r:' + r.id] = r; } });
  renderLegend(); updateLabels();
  if (window.innerWidth < 760) document.getElementById('panel').classList.add('hide');
})();
