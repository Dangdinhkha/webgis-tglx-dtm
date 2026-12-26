from common import *
import json, numpy as np, re
from shapely.geometry import mapping
OUT='out/webgis/'
def save(gdf,name,tol=None,prec=5):
    g=gdf.to_crs(32648)
    if tol: g['geometry']=g.geometry.simplify(tol,preserve_topology=True)
    g=g.to_crs(4326); g=g[~g.geometry.is_empty & g.geometry.notna()]
    js=json.loads(g.to_json(drop_id=True))
    def rnd(o):
        if isinstance(o,float): return round(o,prec)
        if isinstance(o,(list,tuple)): return [rnd(x) for x in o]
        return o
    for f in js['features']: f['geometry']['coordinates']=rnd(f['geometry']['coordinates'])
    s=json.dumps(js,ensure_ascii=False,separators=(',',':'))
    open(OUT+f'geojson/{name}.geojson','w').write(s)
    open(OUT+f'data/{name}.js','w').write(f'window.DATA=window.DATA||{{}};DATA["{name}"]={s};')
    print(name,len(g),round(len(s)/1e6,2),'MB')
def clean(x):
    if x is None or (isinstance(x,float) and np.isnan(x)): return None
    if isinstance(x,str): x=x.strip().replace('\n',' ');  return x or None
    return x
# 1 regions
R=gpd.read_file('work/regions_raw.gpkg')
R['dien_tich_ha']=(R.area/1e4).round(0)
R['dinh_nghia']=['Giới hạn bởi biên giới Việt Nam – Campuchia (Châu Đốc – Hà Tiên), sông Hậu (Châu Đốc – Long Xuyên), kênh Rạch Giá – Long Xuyên và bờ biển Tây (Rạch Giá – Hà Tiên).',
 'Giới hạn bởi biên giới Việt Nam – Campuchia (phía Bắc), sông Tiền (phía Tây Nam), sông Vàm Cỏ Tây (phía Đông) và kênh Bảo Định (Tân An – Mỹ Tho). Một số tài liệu mở rộng tới sông Vàm Cỏ Đông (gồm vùng Đức Huệ).']
R['nguon']='Dựng theo định nghĩa địa lý – thủy văn; ranh giới quốc gia và đường bờ: Overture Maps 2026-11-18 (gốc OSM, ODbL); sông, kênh: MangLuoiSong (dữ liệu dự án). Ranh giới tham khảo, không phải ranh giới pháp lý.'
R['ma']=['TGLX','DTM']
save(R,'vung_nghien_cuu',tol=50)
R.to_crs(32648).to_file('work/regions.gpkg')
# 2 provinces
P=gpd.read_file(SRC+'HanhChinh_Tinh.shp')
P=gpd.GeoDataFrame({'ten':P.Layer},geometry=P.geometry,crs=P.crs)
save(P,'tinh',tol=80)
# 3 communes
X=gpd.read_file(SRC+'RanhGioiXa.shp')
keep=['MaXa','TenXa','LoaiDV','TenTinh','DanSo2025','DT_km2','MatDo','HuyenCu','TinhCu','SapNhap','TruSo','HieuLuc']
X=X[keep+['geometry']]
for c in keep: X[c]=X[c].map(clean)
save(X,'xa',tol=40)
# 4 rivers
S=rivers()
k=['TENSONG','LOAISONG','KENH_SONG','DO_VAO','THUOCHTSON','DAIKM','DTKM2','BeRongsong','DS_TINH','SONG_ID_CU','MA_CAPTREN']
S=S[k+['geometry']].copy()
for c in k: S[c]=S[c].map(clean)
S['TENSONG']=S.TENSONG.map(lambda s: s[0].upper()+s[1:] if isinstance(s,str) else s)
S['KENH_SONG']=S.KENH_SONG.map(lambda s: s.capitalize() if isinstance(s,str) else s)
save(S,'song_chinh',tol=30)
# 5 stations
T=gpd.read_file(SRC+'TramTV.shp')
T=T[['station_na','project_na','reg_name','address','province_n','district_n','commune_na','is_namrom','mnbd1','mnbd2','mnbd3','mnluls','geometry']]
for c in T.columns[:-1]: T[c]=T[c].map(clean)
for c in ['mnbd1','mnbd2','mnbd3','mnluls']: T[c]=T[c].map(lambda v: None if v in (None,'null') else v)
save(T,'tram_kttv')
T2=gpd.read_file(SRC+'TramTV_2.shp')
for c in ['Station','River','River_syst']: T2[c]=T2[c].map(tcvn3).map(clean)
T2=T2[['Station','Station_en','River','River_syst','Sta_level','X','Y','geometry']]; T2=T2.set_crs(4326,allow_override=True)
save(T2,'tram_tv_cap')
# 6 basins
L=gpd.read_file(SRC+'LuuVuc_chinh.shp').set_crs(4326,allow_override=True)
L=L[['HYBAS_ID','PFAF_ID','SUB_AREA','UP_AREA','COAST','geometry']]
save(L,'luu_vuc',tol=100)
# 7 roads (Overture)
r=ov('ov/roads.parquet')
r=r[r['class'].isin(['motorway','trunk','primary'])]
def ref(row):
    rt=row.routes
    if rt is not None:
        refs=[x.get('ref') for x in rt if x.get('network','') and x.get('network','').startswith('VN')]
        refs=[x for x in refs if x]
        if refs: return ', '.join(dict.fromkeys(refs))
    return None
r['so_hieu']=r.apply(ref,axis=1)
r['ten']=r.names.apply(lambda d: d['primary'] if d is not None else None)
r['cap']=r['class'].map({'motorway':'Cao tốc','trunk':'Quốc lộ','primary':'Đường tỉnh / trục chính'})
r=gpd.clip(r,(104.35,9.85,106.85,11.15))
r=r[['cap','ten','so_hieu','geometry']]
r=r.dissolve(by=['cap','ten','so_hieu'],dropna=False).reset_index()
r=r.explode(index_parts=False)
from shapely.ops import linemerge
r=r.dissolve(by=['cap','ten','so_hieu'],dropna=False).reset_index()
r['geometry']=r.geometry.apply(lambda g: linemerge(g) if g.geom_type=='MultiLineString' else g)
save(r,'giao_thong',tol=25)
# 8 places
d=ov('ov/div.parquet')
loc=d[(d.subtype=='locality')&d['class'].isin(['city','town'])&(d.country=='VN')].copy()
loc['ten']=loc.names.apply(lambda n:n['primary'])
loc=loc.cx[104.4:106.8,9.9:11.1]
loc['loai']=loc['class'].map({'city':'Thành phố/đô thị lớn','town':'Đô thị, thị trấn'})
loc=loc[['ten','loai','population','geometry']].drop_duplicates('ten')
save(loc,'dia_danh_dothi')
l=ov('ov/land.parquet'); l['ten']=l.names.apply(lambda d:d['primary'] if d is not None else None)
pk=l[(l['class']=='peak')&l.ten.notna()].copy(); pk['geometry']=pk.geometry.centroid
pk=pk[pk.ten.str.match(r'^(Núi|Vồ|Hòn|Gò)')].cx[104.4:106.8,9.9:11.1]
pk.loc[pk.ten=='Vồ Bồ Hong','ten']='Núi Cấm (đỉnh Vồ Bồ Hong)'
pk['do_cao']=pk.elevation
save(pk[['ten','do_cao','geometry']],'nui')
lu=ov('ov/landuse.parquet'); lu['ten']=lu.names.apply(lambda d:d['primary'] if d is not None else None)
pa=lu[lu['class'].isin(['national_park','nature_reserve','species_management_area'])&lu.ten.notna()&lu.geometry.geom_type.isin(['Polygon','MultiPolygon'])].copy()
pa=pa[~pa.ten.str.contains('Pacific|Tao Đàn|ឧទ្យាន|តំបន់')]
pa['loai']=pa['class'].map({'national_park':'Vườn quốc gia','nature_reserve':'Khu bảo tồn','species_management_area':'Khu bảo tồn loài/sinh cảnh'})
save(pa[['ten','loai','geometry']],'bao_ton',tol=30)
# 9 named canals/rivers from OSM (for labels)
w=ov('ov/water.parquet'); w['ten']=w.names.apply(lambda d:d['primary'] if d is not None else None)
wl=w[w.geometry.geom_type.isin(['LineString','MultiLineString'])&w.ten.notna()&w.subtype.isin(['canal','river'])].copy()
wl=gpd.clip(wl,(104.4,9.9,106.8,11.1))
wl=wl.dissolve(by=['ten','subtype']).reset_index()
wl['len_km']=wl.to_crs(32648).length/1000
wl=wl[wl.len_km>8]
wl['loai']=wl.subtype.map({'canal':'Kênh','river':'Sông/rạch'})
wl['geometry']=wl.geometry.apply(lambda g: linemerge(g) if g.geom_type=='MultiLineString' else g)
save(wl[['ten','loai','len_km','geometry']].assign(len_km=lambda d:d.len_km.round(1)),'kenh_osm',tol=40)
