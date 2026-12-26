import pyarrow.fs as fs, pyarrow.dataset as ds, pyarrow.compute as pc, os, sys, time, pyarrow.parquet as pq
s3=fs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ['HTTPS_PROXY'], tls_ca_file_path='/root/.ccr/ca-bundle.crt')
base='overturemaps-us-west-2/release/2026-11-18.0/'
X0,Y0,X1,Y1=104.3,9.6,107.0,11.4
def q(path,extra=None,cols=None,out=None):
    t=time.time()
    d=ds.dataset(base+path,filesystem=s3,format='parquet')
    f=(pc.field('bbox','xmin')<X1)&(pc.field('bbox','xmax')>X0)&(pc.field('bbox','ymin')<Y1)&(pc.field('bbox','ymax')>Y0)
    if extra is not None: f=f&extra
    tb=d.to_table(filter=f,columns=cols)
    pq.write_table(tb,out); print(path,tb.num_rows,round(time.time()-t),'s',flush=True)
job=sys.argv[1]
if job=='div_area':
    q('theme=divisions/type=division_area',pc.field('subtype').isin(['country','region']),out='ov/div_area.parquet')
if job=='div':
    q('theme=divisions/type=division',pc.field('subtype').isin(['locality','county','region']),out='ov/div.parquet')
if job=='roads':
    q('theme=transportation/type=segment',(pc.field('subtype')=='road')&pc.field('class').isin(['motorway','trunk','primary','secondary']),cols=['id','geometry','bbox','class','names','routes','subclass'],out='ov/roads.parquet')
if job=='water':
    q('theme=base/type=water',pc.field('subtype').isin(['river','canal','lake','reservoir','stream']),cols=['id','geometry','bbox','subtype','class','names'],out='ov/water.parquet')
if job=='landuse':
    q('theme=base/type=land_use',pc.field('subtype').isin(['protected','park']),cols=['id','geometry','bbox','subtype','class','names'],out='ov/landuse.parquet')
if job=='land':
    q('theme=base/type=land',pc.field('class').isin(['peak','hill','volcano','cliff','wetland','marsh','island','islet']),cols=['id','geometry','bbox','subtype','class','names','elevation'],out='ov/land.parquet')
