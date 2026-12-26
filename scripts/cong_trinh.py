import json, math, pyarrow.parquet as pq, shapely
from shapely.ops import linemerge, unary_union
OV='Overture Maps 2026-11-18 (gốc OSM, ODbL)'
OSM='OpenStreetMap qua Overpass API, truy vấn 02/12/2026 (ODbL)'
feats=[]
def add(x,y,**p): feats.append({"type":"Feature","properties":p,"geometry":{"type":"Point","coordinates":[round(x,5),round(y,5)]}})
def near(x,y,d=0.004):
    return any(abs(f['geometry']['coordinates'][0]-x)<d and abs(f['geometry']['coordinates'][1]-y)<d for f in feats)
# ---- 1. Công trình lớn (danh mục tổng hợp) ----
BIG=[
 ("Cống Cái Lớn",105.1317,9.8397,"cong_lon","Kiên Giang","Sông Cái Lớn","Hệ thống thủy lợi Cái Lớn – Cái Bé (giai đoạn 1)","Ngăn mặn, giữ ngọt, kiểm soát triều cho vùng bán đảo Cà Mau","Khởi công 10/2019, đưa vào vận hành 2021–2022; tổng mức đầu tư khoảng 3.300 tỷ đồng; vùng hưởng lợi khoảng 384.000 ha (Kiên Giang, Hậu Giang, Bạc Liêu, Cà Mau, Cần Thơ)","Vị trí: OSM (khu vực thi công cống). Thông tin: Bộ NN&PTNT, báo chí 2019–2022","chính xác"),
 ("Cống Cái Bé",105.1423,9.8506,"cong_lon","Kiên Giang","Sông Cái Bé","Hệ thống thủy lợi Cái Lớn – Cái Bé (giai đoạn 1)","Ngăn mặn, giữ ngọt, kiểm soát triều","Cùng dự án với cống Cái Lớn","Vị trí: OSM. Thông tin: Bộ NN&PTNT","chính xác"),
 ("Cống đập Ba Lai",106.6310,10.1424,"cong_lon","Bến Tre","Sông Ba Lai","Thủy lợi Bắc Bến Tre","Chặn dòng sông Ba Lai, ngăn mặn, tạo hồ trữ ngọt","Xây dựng 2000–2002","Vị trí: OSM. Thông tin: tài liệu ngành thủy lợi","chính xác"),
 ("Cống Láng Thé",106.3071,9.9964,"cong_lon","Trà Vinh","Sông Láng Thé (nhánh Cổ Chiên)","Hệ thống thủy lợi Nam Măng Thít","Ngăn mặn, tiêu úng, kiểm soát triều","Cống ngăn mặn bê tông (OSM: “Dam to prevent sea water intrusion”)","Vị trí: OSM","chính xác"),
 ("Cống Cần Chông",106.1407,9.7613,"cong_lon","Trà Vinh","Sông Cần Chông (nhánh sông Hậu)","Hệ thống thủy lợi Nam Măng Thít","Ngăn mặn, lấy ngọt từ sông Hậu","","Vị trí: OSM (đường qua cống)","chính xác"),
 ("Cống Vàm Bến Tre",106.3480,10.2166,"cong_lon","Bến Tre","Sông Bến Tre – cửa ra sông Hàm Luông","Hệ thống thủy lợi Bắc Bến Tre","Ngăn mặn, trữ ngọt, kiểm soát triều","Hoàn thành khoảng 2022","Vị trí: suy ra tại hợp lưu sông Bến Tre – Hàm Luông (Overture/OSM), cần đối chiếu","gần đúng"),
 ("Cống An Hóa",106.4521,10.3008,"cong_lon","Bến Tre","Kênh Giao Hòa – cửa ra sông Tiền (nhánh Mỹ Tho)","Hệ thống thủy lợi Bắc Bến Tre","Ngăn mặn, trữ ngọt","","Vị trí: suy ra tại đầu kênh Giao Hòa (Overture/OSM), cần đối chiếu","gần đúng"),
 ("Cống Tắc Thủ",105.0870,9.2019,"cong_lon","Cà Mau","Ngã ba sông Tắc Thủ – Ông Đốc – Trẹm","Thủy lợi vùng U Minh – Cà Mau","Ngăn mặn, trữ ngọt cho vùng U Minh","","Vị trí: suy ra tại ngã ba sông (Overture/OSM), cần đối chiếu","gần đúng"),
 ("Cống – âu thuyền Ninh Quới",105.5285,9.5007,"cong_lon","Bạc Liêu (nay thuộc Cà Mau)","Kênh Quản Lộ – Phụng Hiệp","Dự án Quản Lộ – Phụng Hiệp","Kiểm soát mặn, phân ranh ngọt – lợ, giao thông thủy","","Vị trí: suy ra trên kênh QL–PH tại Ninh Quới (Overture/OSM), cần đối chiếu","gần đúng"),
 ("Cống Trà Sư",105.0132,10.6571,"cong_lon","An Giang","Kênh Trà Sư (TGLX)","Kiểm soát lũ Tứ giác Long Xuyên","Kiểm soát lũ tràn từ biên giới vào TGLX","","Vị trí: OSM (đường ĐT955A qua cống)","chính xác"),
 ("Cống Tha La",105.0239,10.6635,"cong_lon","An Giang","Kênh Tha La (TGLX)","Kiểm soát lũ Tứ giác Long Xuyên","Kiểm soát lũ tràn từ biên giới vào TGLX","","Vị trí: OSM (đường ĐT955A qua cống)","chính xác"),
 ("Âu tàu Rạch Chanh",106.3656,10.5575,"au","Long An (nay thuộc Tây Ninh)","Rạch Chanh (nối Vàm Cỏ Tây – kênh Thủ Thừa)","","Âu thuyền giao thông thủy, kiểm soát mặn","","Vị trí: OSM","chính xác"),
 ("Cống Xuân Hòa",106.4108,10.3370,"cong_lon","Tiền Giang (nay thuộc Đồng Tháp)","Vùng ngọt hóa Gò Công","","Ngăn mặn, giữ ngọt","","Vị trí: Overture Places (độ tin cậy 0,71), cần đối chiếu","gần đúng"),
 ("Cống Vàm Kinh",106.7369,10.2760,"cong_lon","Bến Tre","Rạch Vàm Kinh – cửa Đại","","Ngăn mặn ven biển","","Vị trí: OSM","chính xác"),
 ("Cống Thâu Râu",106.5213,9.7298,"cong_lon","Trà Vinh","Ven biển Cầu Ngang","","Ngăn mặn","","Vị trí: OSM (đường qua cống)","chính xác"),
]
for n,x,y,c,tinh,song,ht,cn,tt,src,acc in BIG:
    add(x,y,ten=n,loai=c,tinh=tinh,song=song,he_thong=ht,chuc_nang=cn,thong_tin=tt,nguon=src,vi_tri=acc,cap=1)
# ---- 2. OSM waterway=dam/weir/lock_gate/sluice ----
LO={'dam':'dap','weir':'dap_tran','lock_gate':'au','sluice_gate':'cong','floodgate':'cong','canal':'au'}
LN={'dam':'Đập','weir':'Đập tràn / cống ngăn triều','lock_gate':'Cửa âu / cống','sluice_gate':'Cống','floodgate':'Cống','canal':'Âu thuyền'}
for i,y,x,tg in json.load(open('osm_ov5.json')):
    if x==0 or x>106.86: continue
    if near(x,y): continue
    w=tg.get('waterway'); n=tg.get('name') or (LN[w]+' (OSM, chưa có tên)')
    lo='cong_trieu' if 'ngăn triều' in (tg.get('name') or '') else ('tram_bom' if 'Trạm bơm' in n else LO[w])
    add(x,y,ten=n,loai=lo,osm_id=i,the_osm='waterway='+w+('; lock=yes' if tg.get('lock') else ''),mo_ta=tg.get('description',''),nguon=OSM,vi_tri='chính xác',cap=2)
# ---- 3. Cống trên đường giao thông (Overture bridge tên "Cống ...") ----
t=pq.read_table('/tmp/claude-0/ov/infra.parquet').to_pandas()
t['name']=t.names.apply(lambda n: n['primary'] if n is not None else '')
b=t[(t.subtype=='bridge')&t.name.str.match(r'^(Cống|Đập) ')]
seen=[]
for _,r in b.iterrows():
    c=shapely.from_wkb(r.geometry).centroid
    if c.x>106.86 or c.y<8.5: continue
    if near(c.x,c.y,0.003): continue
    if any(s[0]==r['name'] and abs(s[1]-c.x)<0.01 and abs(s[2]-c.y)<0.01 for s in seen): continue
    seen.append((r['name'],c.x,c.y))
    st=dict(r.source_tags) if r.source_tags is not None else {}
    add(c.x,c.y,ten=r['name'],loai='cong_nho',duong=st.get('ref',''),nguon=OV+' – lớp cầu/cống có tên “Cống …”',vi_tri='vị trí đường qua cống',cap=3)
fc={"type":"FeatureCollection","features":feats}
open('cong_trinh.geojson','w').write(json.dumps(fc,ensure_ascii=False))
open('cong_trinh.js','w').write('window.DATA=window.DATA||{};DATA["cong_trinh"]='+json.dumps(fc,ensure_ascii=False,separators=(',',':'))+';')
import collections; print(len(feats), collections.Counter(f['properties']['loai'] for f in feats))
