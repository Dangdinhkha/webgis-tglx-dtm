from common import *
import numpy as np, rasterio
from rasterio import features
from rasterio.transform import from_origin
from tiler import B
def grid(res):
    W=int(round((B[2]-B[0])/res)); H=int(round((B[3]-B[1])/res))
    return from_origin(B[0],B[3],res,res),H,W
def aoi_mask(res):
    a=ov('ov/div_area.parquet')
    vn=a[(a.country=='VN')&(a.subtype=='country')&(a.is_land)].geometry.iloc[0]
    T,H,W=grid(res)
    return features.rasterize([(vn,1)],out_shape=(H,W),transform=T,fill=0,dtype='uint8').astype(bool)
