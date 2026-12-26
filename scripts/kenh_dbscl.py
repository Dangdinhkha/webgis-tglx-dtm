import json, pyarrow.parquet as pq, shapely, re
from shapely.ops import linemerge, unary_union
t=pq.read_table('/tmp/claude-0/ov/water.parquet').to_pandas()
t['name']=t.names.apply(lambda n: n['primary'] if n is not None else '')
t=t[t.name!='']
t['g']=[shapely.from_wkb(g) for g in t.geometry]
t=t[t.g.apply(lambda g: g.geom_type in ('LineString','MultiLineString'))]
F=[]
for (n,st),grp in t.groupby(['name','subtype']):
    if re.search(r'[ក-៿]',n): n=n.split('/')[-1].strip()  # bỏ phần tiếng Khmer
    if not re.search(r'[A-Za-zÀ-ỹ]',n): continue
    u=unary_union(list(grp.g)); g=linemerge(u) if u.geom_type=="MultiLineString" else u
    g=g.intersection(shapely.box(104.3,8.5,106.86,11.3))
    if g.is_empty: continue
    L=g.length*111  # km gần đúng
    if L<2: continue
    g=g.simplify(0.0004,preserve_topology=False)
    loai={'canal':'Kênh','river':'Sông, rạch','stream':'Rạch, suối'}[st]
    if n.lower().startswith(('kênh','kinh')): loai='Kênh'
    gj=json.loads(json.dumps(shapely.geometry.mapping(g)))
    def rnd(c): return [round(c[0],5),round(c[1],5)] if isinstance(c[0],float) else [rnd(x) for x in c]
    gj['coordinates']=rnd(gj['coordinates'])
    if gj['type'] not in ('LineString','MultiLineString'): continue
    F.append({"type":"Feature","properties":{"ten":n,"loai":loai,"len_km":round(L,1)},"geometry":gj})
fc={"type":"FeatureCollection","features":F}
s=json.dumps(fc,ensure_ascii=False,separators=(',',':'))
open('kenh_osm.geojson','w').write(json.dumps(fc,ensure_ascii=False))
open('kenh_osm.js','w').write('window.DATA=window.DATA||{};DATA["kenh_osm"]='+s+';')
import collections; print(len(F), len(s)/1e6,'MB', collections.Counter(f['properties']['loai'] for f in F))
