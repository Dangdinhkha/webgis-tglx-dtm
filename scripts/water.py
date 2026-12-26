import pyarrow.fs as fs, pyarrow.dataset as ds, pyarrow.compute as pc, os, time, pyarrow.parquet as pq
s3=fs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ['HTTPS_PROXY'], tls_ca_file_path='/root/.ccr/ca-bundle.crt')
base='overturemaps-us-west-2/release/2026-11-18.0/'
X0,Y0,X1,Y1=104.3,8.5,107.1,11.3
d=ds.dataset(base+'theme=base/type=water',filesystem=s3,format='parquet')
f=(pc.field('bbox','xmin')<X1)&(pc.field('bbox','xmax')>X0)&(pc.field('bbox','ymin')<Y1)&(pc.field('bbox','ymax')>Y0)&pc.field('subtype').isin(['river','canal','stream'])
tb=d.to_table(filter=f,columns=['id','geometry','subtype','class','names']);pq.write_table(tb,'water.parquet');print(tb.num_rows)
# Mekong-basin dams
X0,Y0,X1,Y1=97.5,10.0,108.0,34.0
d=ds.dataset(base+'theme=base/type=infrastructure',filesystem=s3,format='parquet')
f=(pc.field('bbox','xmin')<X1)&(pc.field('bbox','xmax')>X0)&(pc.field('bbox','ymin')<Y1)&(pc.field('bbox','ymax')>Y0)&(pc.field('class')=='dam')
tb=d.to_table(filter=f,columns=['id','geometry','class','names','source_tags','wikidata']);pq.write_table(tb,'dams_basin.parquet');print(tb.num_rows)
