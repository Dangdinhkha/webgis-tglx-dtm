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
  var map = L.map('map', {zoomControl: true, preferCanvas: true, minZoom: 6, maxZoom: 18}).fitBounds(BOUNDS);
  map.createPane('rasters'); map.getPane('rasters').style.zIndex = 300;
  map.createPane('polys'); map.getPane('polys').style.zIndex = 410;
  map.createPane('lines'); map.getPane('lines').style.zIndex = 420;
  map.createPane('pts'); map.getPane('pts').style.zIndex = 450;
  var canvasPolys = L.canvas({pane: 'polys'}), canvasLines = L.canvas({pane: 'lines', tolerance: 4});

  var BASES = {
    'Ảnh vệ tinh (Esri)': L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {maxZoom: 18, attribution: 'Ảnh: Esri, Maxar, Earthstar Geographics'}),
    'OpenStreetMap': L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19, attribution: '© OpenStreetMap contributors'}),
    'Nền sáng (CARTO)': L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {maxZoom: 19, attribution: '© OpenStreetMap, © CARTO'}),
    'Địa hình (Esri)': L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', {maxZoom: 18, attribution: 'Esri, HERE, Garmin, USGS'}),
    'Không nền': L.layerGroup()
  };
  var currentBase = BASES['Nền sáng (CARTO)'].addTo(map);
  L.control.scale({metric: true, imperial: false, position: 'bottomleft'}).addTo(map);

  // ---------- Lớp raster ----------
  var R = {};
  RASTERS.forEach(function (c) {
    R[c.id] = L.tileLayer('tiles/' + c.id + '/{z}/{x}/{y}.png', {
      pane: 'rasters', opacity: c.opacity, maxNativeZoom: c.maxNative, maxZoom: 18, minZoom: 6,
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
  var riverLabels = L.layerGroup();
  (D.song_chinh.features || []).forEach(function (f) {
    var p = f.properties; if (!mainNames.test(p.TENSONG)) return;
    var g = L.geoJSON(f).getBounds().getCenter();
    var lay = L.geoJSON(f); var best = null, bd = 1e9;
    lay.eachLayer(function (ll) { var pts = ll.getLatLngs(); var flat = [].concat.apply([], pts.map(function (x) { return Array.isArray(x) ? x : [x]; }));
      flat.forEach(function (q) { var d = q.distanceTo(g); if (d < bd) { bd = d; best = q; } }); });
    if (best) L.marker(best, {icon: L.divIcon({className: 'lbl river', html: p.TENSONG, iconSize: [150, 16], iconAnchor: [75, -4]}), interactive: false, pane: 'pts'}).addTo(riverLabels);
  });
  V.song_group = L.layerGroup([V.song, riverLabels]);

  V.kenh = L.geoJSON(D.kenh_osm, {renderer: canvasLines,
    style: function (f) { return {color: f.properties.loai === 'Kênh' ? '#41b6c4' : '#2c7fb8', weight: 1.3, opacity: 0.9}; },
    onEachFeature: function (f, l) { var p = f.properties; l.bindTooltip(p.ten, {sticky: true}); l.bindPopup('<h4>' + esc(p.ten) + '</h4>' + table([['Loại', p.loai], ['Chiều dài (trong vùng)', fmt(p.len_km, 1) + ' km']], SRC.overture)); }});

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
    riverLabels.eachLayer(function (m) { m.getElement() && (m.getElement().style.display = z >= 9 ? '' : 'none'); });
  }
  map.on('zoomend', updateLabels);

  // ---------- Danh mục lớp ----------
  var VECTORS = [
    {id: 'vung', group: 'rg', name: 'Vùng nghiên cứu: TGLX và ĐTM', layer: V.vung_group, on: true, src: 'Dựng theo định nghĩa địa lý – thủy văn (xem thuyết minh)', legend: {type: 'lines', title: 'Vùng nghiên cứu', items: [['Tứ giác Long Xuyên', '#b2182b', 'dashed'], ['Đồng Tháp Mười', '#7b3294', 'dashed']]}},
    {id: 'tinh', group: 'rg', name: 'Ranh giới tỉnh (sau sáp nhập 2025)', layer: V.tinh, on: true, src: SRC.du_an + ' – HanhChinh_Tinh', legend: {type: 'lines', title: 'Hành chính', items: [['Ranh giới tỉnh', '#444']]}},
    {id: 'xa', group: 'rg', name: 'Ranh giới xã/phường (564 đơn vị)', layer: V.xa, on: false, src: SRC.du_an + ' – RanhGioiXa', legend: {type: 'lines', title: 'Hành chính', items: [['Ranh giới xã/phường', '#8a8f96']]}},
    {id: 'luuvuc', group: 'rg', name: 'Lưu vực HydroBASINS cấp 6', layer: V.luuvuc, on: false, src: SRC.du_an + ' – LuuVuc_chinh', legend: {type: 'lines', title: 'Lưu vực', items: [['Ranh giới lưu vực', '#1b7837', 'dashed']]}},
    {id: 'song', group: 'tv', name: 'Mạng lưới sông chính (249 đoạn)', layer: V.song_group, on: true, src: SRC.du_an + ' – MangLuoiSong', legend: {type: 'lines', title: 'Sông, kênh', items: [['Sông chính (dữ liệu dự án)', '#1f78b4']]}},
    {id: 'kenh', group: 'tv', name: 'Kênh, rạch có tên (OSM)', layer: V.kenh, on: false, src: SRC.overture, legend: {type: 'lines', title: 'Sông, kênh', items: [['Kênh (OSM)', '#41b6c4'], ['Sông, rạch (OSM)', '#2c7fb8']]}},
    {id: 'tram', group: 'tv', name: 'Trạm KTTV và mặn (193 trạm)', layer: V.tram, on: true, src: SRC.du_an + ' – TramTV', legend: {type: 'points', title: 'Trạm quan trắc (theo mạng lưới)', items: [['HYCOS', '#d7301f'], ['WB4', '#2171b5'], ['WB5', '#238b45'], ['Hải văn – xâm nhập mặn (HHXX)', '#6a51a3']]}},
    {id: 'tram2', group: 'tv', name: 'Trạm thủy văn cấp I – III (31 trạm)', layer: V.tram2, on: false, src: SRC.du_an + ' – TramTV_2', legend: {type: 'html', title: 'Trạm thủy văn theo cấp', html: '<div class="row"><span style="width:12px;height:12px;background:#ffd400;border:1.5px solid #222;transform:rotate(45deg);display:inline-block"></span> Cấp I (lớn) → cấp III (nhỏ)</div>'}},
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
    if (p[0] === 'v' && (p[1] === 'dothi' || p[1] === 'nui' || p[1] === 'song')) setTimeout(updateLabels, 0);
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
  document.getElementById('btnPanel').onclick = function () { document.getElementById('panel').classList.toggle('hide'); setTimeout(function () { map.invalidateSize(); }, 50); };

  var ABOUT = window.ABOUT_HTML || '';

  // ---------- Khởi tạo ----------
  renderLayerPanel();
  VECTORS.forEach(function (v) { if (v.on) { v.layer.addTo(map); ACTIVE['v:' + v.id] = v; } });
  RASTERS.forEach(function (r) { if (r.on) { R[r.id].addTo(map); ACTIVE['r:' + r.id] = r; } });
  renderLegend(); updateLabels();
  if (window.innerWidth < 760) document.getElementById('panel').classList.add('hide');
})();
