from common import *
from shapely.geometry import LineString, Point, MultiLineString
from shapely.ops import polygonize, unary_union, linemerge
import numpy as np
a=ov('ov/div_area.parquet')
vn=a[(a.country=='VN')&(a.subtype=='country')&(a.is_land)].to_crs(32648).geometry.iloc[0]
s=rivers()  # UTM48
def extend(ls,d=3000):
    c=list(ls.coords)
    def ext(p0,p1):
        v=np.array(p0)-np.array(p1); n=np.linalg.norm(v); return tuple(np.array(p0)+v/n*d) if n>0 else p0
    return LineString([ext(c[0],c[1])]+c+[ext(c[-1],c[-2])])
def lines(name, minlen=0):
    g=s[s.TENSONG==name].geometry.union_all()
    g=linemerge(g) if g.geom_type=='MultiLineString' else g
    parts=list(g.geoms) if hasattr(g,'geoms') else [g]
    return [extend(p) for p in parts if p.length>minlen]
def build(names, seeds):
    L=[]
    for n in names: L+=lines(n)
    cut=vn.difference(unary_union(L).buffer(400))
    parts=list(cut.geoms) if hasattr(cut,'geoms') else [cut]
    sel=[f for f in parts if any(f.contains(Point(p)) for p in seeds)]
    return unary_union(sel).buffer(400).intersection(vn)
from pyproj import Transformer
tr=Transformer.from_crs(4326,32648,always_xy=True)
seedsT=[tr.transform(105.0,10.35)]
seedsD=[tr.transform(105.9,10.75)]
tglx=build(['Sông Hậu','Sông Rạch Giá-Long Xuyên'],seedsT)
dtm=build(['Sông Tiền','Sông Vàm Cỏ Tây','Sông Bảo Định'],seedsD)
print('TGLX ha',tglx.area/1e4,'DTM ha',dtm.area/1e4)
g=gpd.GeoDataFrame({'ten':['Tứ giác Long Xuyên','Đồng Tháp Mười']},geometry=[tglx,dtm],crs=32648)
g.to_file('work/regions_raw.gpkg')
