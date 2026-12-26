import numpy as np, sys
from scipy import ndimage
from tiler import make_tiles, ramp, classes, B
Z=np.load('work/dem.npy'); res=1/3600
OUT='out/webgis/tiles'
stops=[(-1,(8,48,107)),(0,(33,102,172)),(0.5,(67,147,195)),(1,(146,197,222)),(1.5,(209,229,240)),(2,(255,255,191)),(2.5,(230,245,152)),(3,(171,221,164)),(4,(102,189,99)),(5,(26,152,80)),(8,(254,224,139)),(15,(253,174,97)),(40,(215,48,39)),(150,(140,81,10)),(400,(110,70,50)),(700,(255,255,255))]
cr=ramp(stops)
# hillshade
lat=10.5; dx=res*111320*np.cos(np.radians(lat)); dy=res*110540
Zf=np.where(np.isfinite(Z),Z,0)
gy,gx=np.gradient(Zf,dy,dx)
slope=np.arctan(np.hypot(gx,gy)*3); asp=np.arctan2(-gx,gy)
az,alt=np.radians(315),np.radians(45)
hs=np.sin(alt)*np.cos(slope)+np.cos(alt)*np.sin(slope)*np.cos(az-asp)
hs=np.clip(hs,0,1)
# encode: we tile Z and hillshade jointly by packing hs into fraction channel: tile two arrays -> use complex trick: stack via structured approach
Zc=Z.copy()
H=np.where(np.isfinite(Z),hs,np.nan).astype('float32')
def col(a):
    z=a.real.astype('float32'); h=a.imag.astype('float32')
    z[np.isnan(h)]=np.nan
    rgba=cr(z); k=(0.55+0.45*np.nan_to_num(h,nan=1)/np.cos(np.radians(45))).clip(0,1.15)
    rgba[...,:3]=np.clip(rgba[...,:3]*k[...,None],0,255).astype(np.uint8); return rgba
C=(Z.astype('complex64')); C.imag=H
C.real[np.isnan(Z)]=np.nan; C.imag[np.isnan(Z)]=np.nan
print('dem tiles',make_tiles(C,(B[0],B[1],B[2],B[3]),res,col,OUT+'/dem',8,12,mode='mean'))
# classes on median-smoothed
Zs=ndimage.median_filter(np.where(np.isfinite(Z),Z,-999),size=5); Zs[np.isnan(Z)]=np.nan
cls=np.zeros(Z.shape,np.uint8)
for i,(lo,hi) in enumerate([(-99,1),(1,2),(2,3),(3,5),(5,20),(20,9999)],1):
    cls[(Zs>=lo)&(Zs<hi)]=i
np.save('work/dem_cls.npy',cls)
pal={1:(37,52,148),2:(65,182,196),3:(199,233,180),4:(254,217,118),5:(253,141,60),6:(140,45,4)}
print('cls tiles',make_tiles(cls,B,res,classes(pal),OUT+'/dem_cls',8,12,mode='nearest'))
# area stats per class in regions later
