import geopandas as gpd, pandas as pd, pyarrow.parquet as pq, shapely, sys
sys.path.insert(0,'.')
from tcvn3 import tcvn3
SRC='/mnt/user-data/uploads/Map_DBSCL/'
def ov(p):
    t=pq.read_table(p).to_pandas()
    t['geometry']=shapely.from_wkb(t['geometry'])
    return gpd.GeoDataFrame(t,geometry='geometry',crs=4326)
def rivers():
    s=gpd.read_file(SRC+'MangLuoiSong.shp')
    for c in s.columns:
        if s[c].dtype==object or str(s[c].dtype).startswith('str'): 
            if c!='geometry': s[c]=s[c].map(tcvn3)
    return s
