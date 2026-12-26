import numpy as np, os, math
from PIL import Image
B=(104.40,9.90,106.80,11.10)  # lon0,lat0,lon1,lat1
def tile_bounds(x,y,z):
    n=2**z
    lon0=x/n*360-180; lon1=(x+1)/n*360-180
    lat=lambda yy: math.degrees(math.atan(math.sinh(math.pi*(1-2*yy/n))))
    return lon0,lat(y+1),lon1,lat(y)
def tile_range(z,b=B):
    n=2**z
    x0=int((b[0]+180)/360*n); x1=int((b[2]+180)/360*n)
    def ty(lat): r=math.radians(lat); return int((1-math.log(math.tan(r)+1/math.cos(r))/math.pi)/2*n)
    return x0,x1,ty(b[3]),ty(b[1])
def reduce(V,f,mode):
    if f<=1: return V
    h,w=V.shape; h2,w2=h//f,w//f
    v=V[:h2*f,:w2*f].reshape(h2,f,w2,f)
    if mode=='mean':
        import warnings
        with warnings.catch_warnings():
            warnings.simplefilter('ignore'); return np.nanmean(v,axis=(1,3))
    if mode=='max': return np.nanmax(v,axis=(1,3)) if np.issubdtype(V.dtype,np.floating) else v.max(axis=(1,3))
    return v[:,f//2,:,f//2]
def make_tiles(V, ext, res, colorize, outdir, zmin, zmax, mode='mean', nodata=None, quant=True):
    """V: 2D array on regular lon/lat grid, top-left at (ext[0], ext[3]); res degrees. colorize(arr)->RGBA uint8 (h,w,4)"""
    cnt=0
    for z in range(zmin,zmax+1):
        pxdeg=360/(256*2**z)
        f=max(1,int(pxdeg/res*0.75))
        Vr=reduce(V,f,mode); r=res*f
        H,W=Vr.shape
        x0,x1,y0,y1=tile_range(z)
        for tx in range(x0,x1+1):
            for ty in range(y0,y1+1):
                lo0,la0,lo1,la1=tile_bounds(tx,ty,z)
                lons=lo0+(np.arange(256)+.5)/256*(lo1-lo0)
                n=2**z
                yy=ty+(np.arange(256)+.5)/256
                lats=np.degrees(np.arctan(np.sinh(np.pi*(1-2*yy/n))))
                ci=np.floor((lons-ext[0])/r).astype(int); ri=np.floor((ext[3]-lats)/r).astype(int)
                okc=(ci>=0)&(ci<W); okr=(ri>=0)&(ri<H)
                if not okc.any() or not okr.any(): continue
                sub=Vr[np.clip(ri,0,H-1)][:,np.clip(ci,0,W-1)]
                rgba=colorize(sub)
                rgba[~okr,:,3]=0; rgba[:,~okc,3]=0
                if rgba[...,3].max()==0: continue
                d=f'{outdir}/{z}/{tx}'; os.makedirs(d,exist_ok=True)
                im=Image.fromarray(rgba,'RGBA')
                if quant: im=im.quantize(colors=128,method=Image.Quantize.FASTOCTREE)
                im.save(f'{d}/{ty}.png',optimize=True); cnt+=1
    return cnt
def ramp(stops):
    """stops: list of (value,(r,g,b)) -> function"""
    vs=np.array([s[0] for s in stops],float); cs=np.array([s[1] for s in stops],float)
    def f(a):
        out=np.zeros(a.shape+(4,),np.uint8)
        m=np.isfinite(a)
        for k in range(3): out[...,k]=np.interp(np.where(m,a,0),vs,cs[:,k]).astype(np.uint8)
        out[...,3]=np.where(m,255,0); return out
    return f
def classes(pal):
    """pal: dict value->(r,g,b[,a])"""
    lut=np.zeros((256,4),np.uint8)
    for k,c in pal.items(): lut[k,:len(c)]=c; lut[k,3]=c[3] if len(c)>3 else 255
    def f(a):
        a=np.where(np.isfinite(a),a,0).astype(np.uint8) if np.issubdtype(a.dtype,np.floating) else a
        return lut[a].copy()
    return f
