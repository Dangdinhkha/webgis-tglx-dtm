# -*- coding: utf-8 -*-
"""Chuyển shapefile phân vùng tiêu (UTM 48N) sang GeoJSON WGS84 + tệp JS nhúng cho WebGIS.
Thuần Python (không cần GDAL/geopandas). Chạy:  python scripts/tieu_vung.py  (trong thư mục webgis)
Không sửa dữ liệu gốc; chỉ ghi vào webgis/geojson và webgis/data.
"""
import struct, json, math, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.dirname(HERE)
SRCDIR = os.path.dirname(WEB)
# Cách dùng: python tieu_vung.py [dung_sai_m] [ten_shapefile_khong_duoi] [ten_lop_dau_ra]
TOL = float(sys.argv[1]) if len(sys.argv) > 1 else 40.0   # m, Douglas–Peucker
BASE = os.path.join(SRCDIR, sys.argv[2] if len(sys.argv) > 2 else 'TieuVung_BienHo_Kratie_HOAN_CHINH_v5_UTM48N')
NAME = sys.argv[3] if len(sys.argv) > 3 else 'tieu_vung'

# ---------- DBF ----------
def read_dbf(path, enc):
    b = open(path, 'rb').read()
    n, hlen, rlen = struct.unpack('<IHH', b[4:12])
    fields, p = [], 32
    while b[p] != 0x0D:
        nm = b[p:p + 11].split(b'\0')[0].decode('ascii', 'replace')
        fields.append((nm, chr(b[p + 11]), b[p + 16], b[p + 17])); p += 32
    recs = []
    for i in range(n):
        o = hlen + i * rlen
        if b[o] == 0x2A: recs.append(None); continue
        o += 1; r = {}
        for nm, t, ln, dc in fields:
            raw = b[o:o + ln]; o += ln
            s = raw.decode(enc, 'replace').strip().strip('\0').strip()
            if t in 'NF':
                try:
                    v = float(s) if s else None
                    if v is not None and dc == 0 and v.is_integer(): v = int(v)
                except ValueError: v = None
            elif t == 'L': v = s.upper() in ('T', 'Y') if s else None
            else: v = s or None
            r[nm] = v
        recs.append(r)
    return fields, recs

# ---------- SHP ----------
def read_shp(path):
    b = open(path, 'rb').read(); p = 100; out = []
    while p + 8 <= len(b):
        _, clen = struct.unpack('>ii', b[p:p + 8]); p += 8
        c = b[p:p + clen * 2]; p += clen * 2
        st = struct.unpack('<i', c[:4])[0]
        if st == 0: out.append([]); continue
        if st not in (5, 15, 25): raise SystemExit('Không phải polygon: %d' % st)
        nparts, npts = struct.unpack('<ii', c[36:44])
        parts = list(struct.unpack('<%di' % nparts, c[44:44 + 4 * nparts]))
        q = 44 + 4 * nparts
        pts = struct.unpack('<%dd' % (2 * npts), c[q:q + 16 * npts])
        xy = [(pts[2 * i], pts[2 * i + 1]) for i in range(npts)]
        parts.append(npts)
        out.append([xy[parts[k]:parts[k + 1]] for k in range(nparts)])
    return out

# ---------- hình học ----------
def area(r): return 0.5 * sum(r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1] for i in range(len(r) - 1))
def inside(pt, r):
    x, y = pt; c = False
    for i in range(len(r) - 1):
        (x1, y1), (x2, y2) = r[i], r[i + 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c
def dp(pts, tol):
    if len(pts) < 3: return pts
    keep = [False] * len(pts); keep[0] = keep[-1] = True; st = [(0, len(pts) - 1)]
    while st:
        a, z = st.pop(); (x1, y1), (x2, y2) = pts[a], pts[z]; dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy)
        best, bi = -1, -1
        for i in range(a + 1, z):
            x, y = pts[i]
            d = abs(dy * x - dx * y + x2 * y1 - y2 * x1) / L if L else math.hypot(x - x1, y - y1)
            if d > best: best, bi = d, i
        if best > tol: keep[bi] = True; st += [(a, bi), (bi, z)]
    return [p for p, k in zip(pts, keep) if k]
def simp_ring(r, tol):
    if tol <= 0 or len(r) < 8: return r
    # chia vòng làm 2 nửa để DP không suy biến ở điểm đầu = điểm cuối
    h = len(r) // 2
    s = dp(r[:h + 1], tol)[:-1] + dp(r[h:], tol)
    return s if len(s) >= 4 else r

# ---------- UTM 48N -> WGS84 ----------
A, F = 6378137.0, 1 / 298.257223563; E2 = F * (2 - F); EP2 = E2 / (1 - E2); K0 = 0.9996; LON0 = math.radians(105)
E1 = (1 - math.sqrt(1 - E2)) / (1 + math.sqrt(1 - E2))
def utm2ll(x, y):
    x -= 500000.0; M = y / K0
    mu = M / (A * (1 - E2 / 4 - 3 * E2 ** 2 / 64 - 5 * E2 ** 3 / 256))
    p = mu + (3 * E1 / 2 - 27 * E1 ** 3 / 32) * math.sin(2 * mu) + (21 * E1 ** 2 / 16 - 55 * E1 ** 4 / 32) * math.sin(4 * mu) \
        + (151 * E1 ** 3 / 96) * math.sin(6 * mu) + (1097 * E1 ** 4 / 512) * math.sin(8 * mu)
    s, c, t = math.sin(p), math.cos(p), math.tan(p)
    C1 = EP2 * c * c; T1 = t * t; N1 = A / math.sqrt(1 - E2 * s * s); R1 = A * (1 - E2) / (1 - E2 * s * s) ** 1.5; D = x / (N1 * K0)
    lat = p - (N1 * t / R1) * (D ** 2 / 2 - (5 + 3 * T1 + 10 * C1 - 4 * C1 ** 2 - 9 * EP2) * D ** 4 / 24
                               + (61 + 90 * T1 + 298 * C1 + 45 * T1 ** 2 - 252 * EP2 - 3 * C1 ** 2) * D ** 6 / 720)
    lon = LON0 + (D - (1 + 2 * T1 + C1) * D ** 3 / 6 + (5 - 2 * C1 + 28 * T1 - 3 * C1 ** 2 + 8 * EP2 + 24 * T1 ** 2) * D ** 5 / 120) / c
    return [round(math.degrees(lon), 5), round(math.degrees(lat), 5)]

def main():
    try: sys.stdout.reconfigure(encoding='utf-8')
    except Exception: pass
    enc = 'utf-8'
    if os.path.exists(BASE + '.cpg'):
        e = open(BASE + '.cpg').read().strip().lower()
        enc = {'utf-8': 'utf-8', 'utf8': 'utf-8', '65001': 'utf-8'}.get(e, e or 'utf-8')
    fields, recs = read_dbf(BASE + '.dbf', enc)
    shapes = read_shp(BASE + '.shp')
    print('Mã hóa:', enc, '| Số đối tượng:', len(shapes))
    print('Trường:', [(f[0], f[1], f[2], f[3]) for f in fields])
    feats, nin, nout = [], 0, 0
    for i, (rings, rec) in enumerate(zip(shapes, recs)):
        if not rings or rec is None: continue
        outers, holes = [], []
        tot = 0.0
        for r in rings:
            if len(r) < 4: continue
            a = area(r); tot += -a
            nin += len(r); rs = simp_ring(r, TOL); nout += len(rs)
            (outers if a < 0 else holes).append((r, rs))
        if not outers:  # vòng ngược chiều: coi tất cả là vòng ngoài
            outers, holes = holes, []; tot = -tot
        polys = [[o[1]] for o in outers]
        for h in holes:
            for k, o in enumerate(outers):
                if inside(h[0][0], o[0]): polys[k].append(h[1]); break
        coords = [[[utm2ll(x, y) for x, y in ring] for ring in poly] for poly in polys]
        geom = {'type': 'Polygon', 'coordinates': coords[0]} if len(coords) == 1 else {'type': 'MultiPolygon', 'coordinates': coords}
        props = dict(rec); props['_dt_km2'] = round(abs(tot) / 1e6, 2)
        feats.append({'type': 'Feature', 'properties': props, 'geometry': geom})
    fc = {'type': 'FeatureCollection', 'name': NAME, 'features': feats}
    s = json.dumps(fc, ensure_ascii=False, separators=(',', ':'))
    open(os.path.join(WEB, 'geojson', NAME + '.geojson'), 'w', encoding='utf-8').write(s)
    open(os.path.join(WEB, 'data', NAME + '.js'), 'w', encoding='utf-8').write('window.DATA=window.DATA||{};DATA["%s"]=%s;' % (NAME, s))
    print('Điểm: %d -> %d (dung sai %.0f m) | %.2f MB' % (nin, nout, TOL, len(s.encode('utf-8')) / 1e6))
    print('Tổng diện tích: %.0f km2' % sum(f['properties']['_dt_km2'] for f in feats))
    for f in feats[:60]:
        print(json.dumps(f['properties'], ensure_ascii=False))
    xs = [c[0] for f in feats for poly in ([f['geometry']['coordinates']] if f['geometry']['type'] == 'Polygon' else f['geometry']['coordinates']) for c in poly[0]]
    ys = [c[1] for f in feats for poly in ([f['geometry']['coordinates']] if f['geometry']['type'] == 'Polygon' else f['geometry']['coordinates']) for c in poly[0]]
    print('BBOX lon %.4f..%.4f lat %.4f..%.4f' % (min(xs), max(xs), min(ys), max(ys)))

if __name__ == '__main__':
    main()
