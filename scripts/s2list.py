import requests, re, json, sys, concurrent.futures as cf, datetime as dt
BK='https://sentinel-cogs.s3.us-west-2.amazonaws.com'
TILES=['48PVR','48PVS','48PVT','48PWR','48PWS','48PWT','48PXR','48PXS','48PXT']
def ls(prefix):
    r=requests.get(BK,params={'list-type':2,'prefix':prefix,'delimiter':'/'},timeout=60).text
    return re.findall(r'<Prefix>([^<]+)</Prefix>',r)[1:]
def scenes(year, m0=9, m1=11):
    out=[]
    jobs=[(t,mm) for t in TILES for mm in range(m0,m1+1)]
    with cf.ThreadPoolExecutor(16) as ex:
        for res in ex.map(lambda a: ls(f'sentinel-s2-l2a-cogs/{a[0][:2]}/{a[0][2]}/{a[0][3:]}/{year}/{a[1]}/'),jobs): out+=res
    # keep latest processing per (tile,date)
    d={}
    for p in out:
        n=p.rstrip('/').split('/')[-1]; sat,tile,date,proc,_=n.split('_')
        k=(tile,date)
        if k not in d or int(proc)>int(d[k][1]): d[k]=(p,proc)
    sel=[]
    for (tile,date),(p,_) in d.items():
        dd=dt.date(int(date[:4]),int(date[4:6]),int(date[6:]))
        if dt.date(year,9,15)<=dd<=dt.date(year,11,15): sel.append(p)
    return sorted(sel)
def cloud(p):
    n=p.rstrip('/').split('/')[-1]
    try: return requests.get(f'{BK}/{p}{n}.json',timeout=60).json()['properties'].get('eo:cloud_cover',100)
    except Exception as e: return 100
if __name__=='__main__':
    res={}
    for y in map(int,sys.argv[1:]):
        s=scenes(y)
        with cf.ThreadPoolExecutor(16) as ex: cc=list(ex.map(cloud,s))
        res[y]=[(p,c) for p,c in zip(s,cc)]
        print(y,len(s),'cloud<80:',sum(c<80 for c in cc),'cloud<50:',sum(c<50 for c in cc))
    json.dump(res,open('work/s2scenes.json','w'))
