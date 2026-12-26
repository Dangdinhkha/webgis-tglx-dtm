import numpy as np, json, base64, geopandas as gpd, rasterio
from rasterio import features
from rasterio.transform import from_origin
from tiler import make_tiles, classes, ramp, B
YEARS=['2018','2022','2024','2025','2026']
RES=1/1800; H=int(round((B[3]-B[1])/RES)); W=int(round((B[2]-B[0])/RES))
def resamp(a,src_res,how='nearest'):
    f=src_res; ys=((np.arange(H)+.5)*RES/f).astype(int); xs=((np.arange(W)+.5)*RES/f).astype(int)
    ys=np.clip(ys,0,a.shape[0]-1); xs=np.clip(xs,0,a.shape[1]-1)
    return a[ys][:,xs]
seas=resamp(np.load('work/gsw_seasonality.npy'),1/4000)
occ=resamp(np.load('work/gsw_occurrence.npy'),1/4000)
dcls=resamp(np.load('work/dem_cls.npy'),1/3600)
aoi=dcls>0
perm=(seas==12)
OUT='out/webgis/tiles'
F={}
for y in YEARS:
    z=np.load(f'work/s2_{y}.npz'); nv=z['nv'].astype('float32'); nw=z['nw'].astype('float32')
    fr=np.where(nv>=2,nw/np.maximum(nv,1),np.nan); fr[~aoi]=np.nan
    F[y]=(fr,nv)
    c=np.zeros((H,W),np.uint8)
    c[(fr>=0.2)&(fr<0.5)]=1; c[(fr>=0.5)&(fr<0.8)]=2; c[fr>=0.8]=3
    c[perm&aoi]=4; c[(nv<2)&aoi]=5
    pal={1:(198,219,239),2:(107,174,214),3:(33,113,181),4:(8,29,88),5:(200,200,200,90)}
    print(y,'tiles',make_tiles(c,B,RES,classes(pal),f'{OUT}/lu_{y}',8,12,mode='nearest',quant=False))
# potential flood index
nfl=sum(((F[y][0]>=0.5)&~perm).astype(int) for y in YEARS)
pot=np.zeros((H,W),np.uint8)
pot[aoi&(dcls==2)]=1
pot[aoi&(dcls==1)]=2
pot[aoi&(((nfl>=1)&(nfl<3))|((occ>=10)&(occ<50)&(occ!=255)))]=3
pot[aoi&((nfl>=3)|((occ>=50)&(occ!=255)))]=4
pot[aoi&perm]=5
pal={1:(255,237,160),2:(254,178,76),3:(116,169,207),4:(5,112,176),5:(8,29,88)}
print('pot',make_tiles(pot,B,RES,classes(pal),f'{OUT}/ngap_tiem_nang',8,12,mode='nearest',quant=False))
np.save('work/pot.npy',pot); np.save('work/nfl.npy',nfl)
# ---- region statistics
R=gpd.read_file('work/regions.gpkg').to_crs(4326)
T=from_origin(B[0],B[3],RES,RES)
lat=B[3]-(np.arange(H)+.5)*RES
pa=(RES*111320*np.cos(np.radians(lat)))*(RES*110574)/1e6  # km2 per pixel per row
PA=np.repeat(pa[:,None],W,axis=1)
wc=resamp(np.load('work/wc2021.npy'),1/4000); wc0=resamp(np.load('work/wc2020.npy'),1/4000)
stats={}
for _,r in R.iterrows():
    m=features.rasterize([(r.geometry,1)],out_shape=(H,W),transform=T).astype(bool)
    s={'dien_tich_km2':round(float(PA[m].sum()),1)}
    s['dia_hinh']={str(k):round(float(PA[m&(dcls==k)].sum()),1) for k in range(1,7)}
    s['wc2020']={str(k):round(float(PA[m&(wc0==k)].sum()),1) for k in [10,20,30,40,50,60,80,90,95]}
    s['wc2021']={str(k):round(float(PA[m&(wc==k)].sum()),1) for k in [10,20,30,40,50,60,80,90,95]}
    s['lu']={}
    for y in YEARS:
        fr,nv=F[y]
        s['lu'][y]={'ngap_km2':round(float(PA[m&(fr>=0.5)&~perm].sum()),1),'thieu_quan_trac_km2':round(float(PA[m&(nv<2)].sum()),1)}
    s['tiem_nang']={str(k):round(float(PA[m&(pot==k)].sum()),1) for k in range(1,6)}
    stats[r.ma]=s
json.dump(stats,open('out/webgis/data/thong_ke.json','w'),ensure_ascii=False,indent=1)
open('out/webgis/data/thong_ke.js','w').write('window.DATA=window.DATA||{};DATA.thong_ke='+json.dumps(stats,ensure_ascii=False)+';')
print(json.dumps(stats,ensure_ascii=False)[:3000])
# ---- query grid 0.002 deg
QR=1/360; qh=int(round((B[3]-B[1])/QR)); qw=int(round((B[2]-B[0])/QR))
def q(a,src_res):
    ys=((np.arange(qh)+.5)*QR/src_res).astype(int); xs=((np.arange(qw)+.5)*QR/src_res).astype(int)
    return a[np.clip(ys,0,a.shape[0]-1)][:,np.clip(xs,0,a.shape[1]-1)]
Z=np.load('work/dem.npy'); f=int(round(QR*3600))
Zm=np.nanmean(Z[:qh*f,:qw*f].reshape(qh,f,qw,f),axis=(1,3))
dem_dm=np.where(np.isfinite(Zm),np.round(Zm*10),-32768).astype('<i2')
layers={'dem_dm':dem_dm,'wc2020':q(np.load('work/wc2020.npy'),1/4000).astype('u1'),'wc2021':q(np.load('work/wc2021.npy'),1/4000).astype('u1'),
        'gsw_occ':q(np.load('work/gsw_occurrence.npy'),1/4000).astype('u1'),'pot':q(pot,RES).astype('u1')}
for y in YEARS:
    fr=F[y][0]; layers['lu'+y]=q(np.where(np.isfinite(fr),np.round(fr*100),255).astype('u1'),RES)
enc={k:base64.b64encode(v.tobytes()).decode() for k,v in layers.items()}
meta={'x0':B[0],'y1':B[3],'res':QR,'w':qw,'h':qh,'dtype':{k:str(v.dtype) for k,v in layers.items()}}
open('out/webgis/data/luoi_truy_van.js','w').write('window.DATA=window.DATA||{};DATA.grid='+json.dumps({'meta':meta,'b64':enc})+';')
