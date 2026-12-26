from aoi import *
import glob, numpy as np, rasterio
from rasterio.merge import merge
from tiler import make_tiles, ramp, classes, B
res=1/3600
srcs=[rasterio.open(f) for f in glob.glob('dem/*.tif')]
arr,T=merge(srcs,bounds=B,res=res,nodata=-9999)
Z=arr[0].astype('float32'); Z[Z==-9999]=np.nan
m=aoi_mask(res); print(Z.shape,m.shape)
Z=Z[:m.shape[0],:m.shape[1]]; Z[~m]=np.nan
np.save('work/dem.npy',Z)
# write COG-ish GeoTIFF for user
with rasterio.open('work/dem_glo30_aoi.tif','w',driver='GTiff',height=Z.shape[0],width=Z.shape[1],count=1,dtype='float32',crs='EPSG:4326',transform=T,nodata=np.nan,compress='deflate',predictor=3,tiled=True,blockxsize=512,blockysize=512) as d: d.write(Z,1)
print(np.nanpercentile(Z,[1,5,25,50,75,95,99]))
