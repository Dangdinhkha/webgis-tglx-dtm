import json, sys, numpy as np, rasterio, time, concurrent.futures as cf, os
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_origin
from tiler import B
os.environ.setdefault('GDAL_HTTP_MULTIRANGE','YES'); os.environ['CPL_VSIL_CURL_ALLOWED_EXTENSIONS']='.tif'
os.environ['GDAL_DISABLE_READDIR_ON_OPEN']='EMPTY_DIR'; os.environ['CURL_CA_BUNDLE']='/root/.ccr/ca-bundle.crt'
BK='/vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/'
RES=1/1800
W=int(round((B[2]-B[0])/RES)); H=int(round((B[3]-B[1])/RES)); DT=from_origin(B[0],B[3],RES,RES)
N=1830
def scene(p):
    try:
        with rasterio.Env(GDAL_HTTP_MAX_RETRY=3,GDAL_HTTP_RETRY_DELAY=2):
            with rasterio.open(BK+p+'SCL.tif') as s:
                scl=s.read(1,out_shape=(N,N),resampling=Resampling.nearest); crs=s.crs
                T=s.transform*s.transform.scale(s.width/N,s.height/N)
            g=rasterio.open(BK+p+'B03.tif').read(1,out_shape=(N,N),resampling=Resampling.average).astype('float32')
            sw=rasterio.open(BK+p+'B11.tif').read(1,out_shape=(N,N),resampling=Resampling.average).astype('float32')
        valid=np.isin(scl,[2,4,5,6,7])&(g>0)&(sw>0)
        mndwi=(g-sw)/(g+sw+1e-6)
        water=valid&((mndwi>0.0)|(scl==6))
        code=np.where(valid,np.where(water,2,1),0).astype('uint8')
        out=np.zeros((H,W),np.uint8)
        reproject(code,out,src_transform=T,src_crs=crs,dst_transform=DT,dst_crs='EPSG:4326',resampling=Resampling.nearest,src_nodata=0,dst_nodata=0)
        return out
    except Exception as e:
        print('ERR',p,e,flush=True); return None
if __name__=='__main__':
    S=json.load(open('work/s2scenes.json'))
    for y in sys.argv[1:]:
        sc=[p for p,c in S[y] if c<90]
        nv=np.zeros((H,W),np.uint16); nw=np.zeros((H,W),np.uint16); t=time.time(); k=0
        with cf.ThreadPoolExecutor(12) as ex:
            for o in ex.map(scene,sc):
                k+=1
                if o is None: continue
                nv+=(o>0); nw+=(o==2)
                if k%25==0: print(y,k,len(sc),round(time.time()-t),flush=True)
        np.savez_compressed(f'work/s2_{y}.npz',nv=nv,nw=nw)
        print('done',y,len(sc),round(time.time()-t),flush=True)
