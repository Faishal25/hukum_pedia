import sys,zipfile,re,json,html,collections,time
src,out=sys.argv[1:3]; t=time.time()
z=zipfile.ZipFile(src); m=[i for i in z.infolist() if i.filename.endswith('.graphml')][0]
print(src,m.filename,m.file_size,flush=True)
keys={};rel=collections.Counter();lab=collections.Counter();nn=0;dup=set();dups=0;emb=None
f=z.open(m); fo=open(out+'.nodes.jsonl','w',encoding='utf8'); fe=open(out+'.edges.jsonl','w',encoding='utf8')
buf=None;kind=None;cur=None
at=lambda s,a: html.unescape(re.search(a+r'="([^"]*)"',s).group(1))
key=None;val=None
def close():
    global nn,dups
    if kind=='n':
        nn+=1
        if cur['id'] in dup: dups+=1
        dup.add(cur['id'])
        t_='doc' if cur.get('tentang') is not None else 'bab' if cur.get('nomorBab') is not None else 'pasal'
        lab[t_]+=1; lab[t_+('+isi' if cur.get('isi') else '-isi')]+=1
        cur['type']=t_; fo.write(json.dumps(cur,ensure_ascii=False)+'\n')
    else:
        rel[cur.get('relation')]+=1; fe.write(json.dumps([cur['s'],cur['t'],cur.get('relation'),cur.get('weight')],ensure_ascii=False)+'\n')
import io
for raw in io.BufferedReader(f,1<<20):
    if key is not None:           # multi-line value
        val.append(raw)
        if b'</data>' in raw:
            v=b''.join(val).decode('utf8'); v=v[:v.rindex('</data>')]
            if not key.startswith('embedding'): cur[key]=html.unescape(v)
            key=None
        continue
    s=raw.lstrip()
    if s.startswith(b'<graph') and b'<node' in s: s=s[s.index(b'<node'):]
    if s.startswith(b'<graphml') and b'<key' in s: s=s[s.index(b'<key'):]
    if s.startswith(b'<data'):
        k=keys[s[11:s.index(b'"',11)].decode()]
        if s.rstrip().endswith(b'/>'): continue
        if k.startswith('embedding') and b'</data>' in s:
            if emb is None: emb=(len(s),s[:120].decode())
            continue
        if b'</data>' in s:
            v=s.decode('utf8'); cur[k]=html.unescape(v[v.index('>')+1:v.rindex('</data>')])
        else: key=k; val=[s[s.index(b'>')+1:]]
    elif s.startswith(b'<node'):
        cur={'id':at(s.decode('utf8'),'id')}; kind='n'
        if s.rstrip().endswith(b'/>'): close()
    elif s.startswith(b'<edge'):
        d=s.decode('utf8'); cur={'s':at(d,'source'),'t':at(d,'target')}; kind='e'
        if s.rstrip().endswith(b'/>'): close()
    elif s.startswith((b'</node',b'</edge')): close()
    elif s.startswith(b'<key'):
        d=s.decode(); keys[at(d,' id')]=at(d,'attr.name')
print(src,'nodes',nn,'dupids',dups,dict(lab),'edges',dict(rel),'emb',emb,round(time.time()-t),'s')
