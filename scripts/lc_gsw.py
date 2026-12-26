from aoi import *
import glob, numpy as np, rasterio
from rasterio.merge import merge
from rasterio.enums import Resampling
from tiler import make_tiles, ramp, classes, B
res=1/4000
m=aoi_mask(res)
def mos(files,resamp=Resampling.mode,nd=0):
    a,T=merge([rasterio.open(f) for f in files],bounds=B,res=res,resampling=resamp,nodata=nd)
    a=a[0][:m.shape[0],:m.shape[1]].copy(); return a,T
OUT='out/webgis/tiles'
WC={10:(0,100,0),20:(255,187,34),30:(255,255,76),40:(240,150,255),50:(250,0,0),60:(180,180,180),70:(240,240,240),80:(0,100,200),90:(0,150,160),95:(0,207,117),100:(250,230,160)}
for y,v in [(2020,'v100'),(2021,'v200')]:
    a,T=mos(sorted(glob.glob(f'lc/*{y}*')))
    a[~m]=0; np.save(f'work/wc{y}.npy',a)
    print(y,'tiles',make_tiles(a,B,res,classes(WC),f'{OUT}/wc{y}',8,13,mode='nearest',quant=False))
for v in ['occurrence','seasonality','transitions','recurrence']:
    a,T=mos(sorted(glob.glob(f'gsw/{v}_*')),Resampling.nearest,nd=255)
    a[~m]=255; np.save(f'work/gsw_{v}.npy',a)
occ=np.load('work/gsw_occurrence.npy').astype('float32'); occ[(occ==255)|(occ==0)]=np.nan
cr=ramp([(1,(255,240,200)),(10,(198,219,239)),(25,(158,202,225)),(50,(66,146,198)),(75,(8,81,156)),(100,(8,48,107))])
print('occ',make_tiles(occ,B,res,cr,f'{OUT}/gsw_occ',8,13,mode='nearest'))
tr=np.load('work/gsw_transitions.npy'); tr[tr==255]=0
TP={1:(0,0,255),2:(34,177,76),3:(209,16,45),4:(153,217,234),5:(181,230,29),6:(230,161,170),7:(255,127,39),8:(255,201,14),9:(127,127,127),10:(195,195,195)}
print('trans',make_tiles(tr,B,res,classes(TP),f'{OUT}/gsw_trans',8,13,mode='nearest',quant=False))
