import os,sys,subprocess,random,time,json
from concurrent.futures import ThreadPoolExecutor
D,out,n,budget=sys.argv[1],sys.argv[2],int(sys.argv[3]),float(sys.argv[4])
fs=sorted(e.name for e in os.scandir(D)); random.seed(3)
if n: fs=random.sample(fs,n)
t=time.time()
def f(name):
    o=os.path.join(out,name[:-4]+'.txt')
    if os.path.exists(o): return name,os.path.getsize(o),'cached'
    if time.time()-t>budget: return name,-1,'pending'
    try:
        r=subprocess.run(['pdftotext','-enc','UTF-8',os.path.join(D,name),o+'.tmp'],capture_output=True,timeout=60)
        if r.returncode or not os.path.exists(o+'.tmp'): return name,-1,'err '+r.stderr.decode(errors='replace')[-120:]
        os.replace(o+'.tmp',o); return name,os.path.getsize(o),'ok'
    except subprocess.TimeoutExpired: return name,-1,'timeout'
with ThreadPoolExecutor(6) as ex: R=list(ex.map(f,fs))
json.dump(R,open(out+'.json','w',encoding='utf8'),ensure_ascii=False)
import collections
print(collections.Counter(r[2][:8] for r in R),'text>1500:',sum(r[1]>1500 for r in R),'scanned/empty:',sum(0<=r[1]<=1500 for r in R),'MB text',sum(max(r[1],0) for r in R)/1e6,round(time.time()-t),'s')
