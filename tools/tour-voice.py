"""Offline, local-only ship tour dialogue production.

Run from this project's root. Original masters remain untouched. Reading a
cached recognizer is optional. No microphones, remote services or game calls.
Only --install can touch product data and it requires all 54 checked tracks.
"""
from __future__ import annotations
import argparse, hashlib, json, math, os, re, subprocess, sys, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VAULT = ROOT / 'out' / '接口留存-1226' / 'Artlist-原音' / '完整下载'
BASE = ROOT / 'out' / 'qa1226' / 'tour-voice-all'
V5 = ROOT / 'MERIDIAN-1.2' / 'app' / 'src' / 'renderer' / 'v5'
GREETINGS = ROOT / 'star-big-title-0.3.0' / 'src' / 'voices'
TEMP = BASE / 'alignment'
TRACKS = BASE / 'tracks'
RATE, STEP = 48000, 240  # 5 ms energy samples
TEMP.mkdir(parents=True, exist_ok=True)
os.environ.update(HF_HUB_OFFLINE='1', TRANSFORMERS_OFFLINE='1', HF_HUB_DISABLE_TELEMETRY='1',
                  DO_NOT_TRACK='1', OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='2',TMP=str(TEMP),TEMP=str(TEMP))
import numpy as np
from rapidfuzz.distance import Levenshtein

def read(p):
    return json.loads(p.read_text(encoding='utf-8-sig'))

def put(p, x):
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(x, ensure_ascii=False, indent=2, allow_nan=False)+'\n', encoding='utf-8', newline='\n')

def digest(f):
    return hashlib.sha256(f.read_bytes()).hexdigest()

def checked(rule, message):
    if not rule:
        raise ValueError(message)

def ff(*args, data=None):
    return subprocess.run(['ffmpeg','-hide_banner','-nostdin','-loglevel','error','-xerror','-threads','2',*map(str,args)],
                          input=data, stdout=subprocess.PIPE, timeout=180, check=True).stdout

def decode(src):
    data=ff('-i',src,'-map','0:a:0','-ac','1','-ar',RATE,'-f','f32le','-')
    samples=np.frombuffer(data,dtype='<f4')
    checked(len(samples)>RATE*.1 and np.isfinite(samples).all() and np.max(np.abs(samples))>.001, 'invalid audio '+src.name)
    return samples

def local_model(name):
    from faster_whisper import WhisperModel
    folder=Path.home()/'.cache'/'huggingface'/'hub'/('models--Systran--faster-whisper-'+name)/'snapshots'
    candidates=[p for p in folder.glob('*') if all((p/f).is_file() for f in ('model.bin','tokenizer.json','config.json'))]
    checked(candidates,'no offline '+name+' model in the local cache')
    return WhisperModel(str(sorted(candidates)[0]),device='cpu',compute_type='int8',cpu_threads=3,local_files_only=True)

def transcribe(name, src, mdl, cache, overwrite):
    dest=TEMP/(name+'-'+mdl+'.json')
    fingerprint=digest(src)
    if dest.is_file() and not overwrite and read(dest)['sha256']==fingerprint:
        return
    if not cache:
        cache.append(local_model(mdl))
    chunks,meta=cache[0].transcribe(str(src),language='en',beam_size=3,word_timestamps=True,
        temperature=0,condition_on_previous_text=False,vad_filter=False,initial_prompt=None)
    words=[]
    for seg in chunks:
        words.extend([round(float(w.start),3),round(float(w.end),3),w.word.strip(),round(float(w.probability),4)] for w in seg.words)
    checked(len(words)>=2,'no transcript '+name)
    checked(fingerprint==digest(src), 'master changed during analysis')
    put(dest,{'audio':src.name,'model':mdl,'sha256':fingerprint,'duration':meta.duration,'words':words})
    print(name,round(meta.duration,2),'seconds',len(words),'words',flush=True)

ones='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
tens=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety']
def say(n):
    if n>=1000000:return ' '.join(ones[int(c)] for c in str(n))
    if n<20:return ones[n]
    if n<100:return tens[n//10]+(' '+say(n%10) if n%10 else '')
    mult,scale=(100,'hundred') if n<1000 else (1000,'thousand')
    return say(n//mult)+' '+scale+(' '+say(n%mult) if n%mult else '')

def normalized(text):
    text=unicodedata.normalize('NFKD',text).lower()
    text=re.sub(r'(?<=\d),(?=\d{3})','',text)
    text=re.sub(r'\d+',lambda m:' '+say(int(m[0]))+' ',text)
    text=re.sub(r"['’]",'',text)
    text=re.sub(r'\b(?:and)\b','',text)
    return re.sub('[^a-z]','',text).replace('misk','misc').replace('hundredeye','hundredi')

def envelope(pcm):
    a=pcm[:len(pcm)//STEP*STEP].reshape(-1,STEP)
    rms=np.sqrt(np.mean(a*a,axis=1,dtype=np.float64)+1e-12)
    db=20*np.log10(rms)
    threshold=max(-59.,min(-41.,np.percentile(db,87)-32.))
    return db,float(threshold)

def quiet_runs(db, threshold):
    edges=np.flatnonzero(np.diff(np.r_[0,(db<threshold).astype(int),0]))
    return [(i/200,j/200) for i,j in edges.reshape(-1,2) if j-i>=8]

def char_anchors(lines, words):
    scripts=[normalized(x['line']) for x in lines]
    words_clean=[normalized(w[2]) for w in words]
    wmap=[i for i,w in enumerate(words_clean) for _ in w]
    lmap=[i for i,w in enumerate(scripts) for _ in w]
    a,b=''.join(scripts),''.join(words_clean)
    found=[[] for _ in lines]
    for tag,ai,aj,bi,bj in Levenshtein.opcodes(a,b):
        if tag=='equal':
            for pi,qi in zip(range(ai,aj),range(bi,bj)):
                found[lmap[pi]].append(wmap[qi])
    anchors=[]
    for idx,lst in enumerate(found):
        checked(lst, 'no matching words '+lines[idx]['id'])
        kept=[i for i in sorted(set(lst)) if lst.count(i)>=min(2,len(words_clean[i]))]
        if len(kept)<2:kept=lst
        first,last=kept[0],kept[-1]
        heard=' '.join(w[2] for w in words[first:last+1])
        anchors.append(dict(first=first,last=last,confidence=round(Levenshtein.normalized_similarity(scripts[idx],normalized(heard)),3),
                            observed=heard,start=words[first][0],end=words[last][1]))
    return anchors

def find_cut(a,b,db,runs):
    # Prefer a real inter-sentence gap. Adjacent words are rough anchors only.
    left=a['end']; right=b['start']
    low,high=min(left,right),max(left,right)
    center=(left+right)*.5
    restrict=(max(a['start']+.12,low-1.1),min(b['end']-.12,high+1.1))
    choices=[]
    for lo,hi in runs:
        mid=(lo+hi)*.5
        if mid<restrict[0] or mid>restrict[1]:continue
        outside=max(0,lo-high,low-hi)
        cost=outside*1.15+.31*abs(center-mid)-min(.85,hi-lo)*.99
        choices.append((cost,mid,hi-lo))
    if choices:
        _,mid,gap=min(choices)
    else:
        lo,hi=max(0,int((center-.17)*200)),min(len(db),int((center+.17)*200)+1)
        mid=((lo+int(np.argmin(db[lo:hi])))+.5)/200 if lo<hi else center
        gap=0.
    return round(mid,4),round(gap,3),round(abs(mid-center),3)

def analyze(name,src,batch,model):
    ref=read(TEMP/(name+'-'+model+'.json'))
    checked(ref['sha256']==digest(src),'stale transcript '+name)
    lines=batch['lines']; pcm=decode(src);db,threshold=envelope(pcm);runs=quiet_runs(db,max(-46.,min(-36.,threshold+11.)))
    anchors=char_anchors(lines,ref['words'])
    cuts=[(0.,0.,0.)]
    edits=read(BASE/'cuts.json').get(name,{}) if (BASE/'cuts.json').is_file() else {}
    for i,(a,b) in enumerate(zip(anchors,anchors[1:])):
        point=find_cut(a,b,db,runs)
        replacement=edits.get(lines[i]['id'])
        if replacement is not None:
            point=(float(replacement),.0,0.)
        cuts.append(point)
    cuts.append((len(pcm)/RATE,.5,.0))
    rows=[]
    for i,(line,anchor) in enumerate(zip(lines,anchors)):
        lo,hi=cuts[i][0],cuts[i+1][0];gap,error=cuts[i+1][1:]
        qc=[]
        a,b=round(lo*200),round(hi*200)
        active=np.flatnonzero(db[a:b]>=threshold)
        if active.size<8:qc.append('missing')
        if gap<.105 and line['id'] not in edits:qc.append('gap')
        if error>.48:qc.append('distance')
        if anchor['confidence']<.78:qc.append('text')
        if active.size:
            start=max(lo,(a+int(active[0]))/200-.064)
            end=min(hi,(a+int(active[-1])+1)/200+.118)
            wps=len(line['line'].split())/max(.2,end-start)
            if wps>4.75 or (wps<1.05 and len(line['line'].split())>5):qc.append('rate')
        else:start,end=lo,hi
        zone=db[max(0,b-2):b+2]
        level=round(float(np.max(zone)),1) if zone.size else -100
        rows.append(dict(id=line['id'],text=line['line'],start=round(start,4),end=round(end,4),cutAfter=round(hi,4),
                      gap=gap,level=level,error=error,confidence=anchor['confidence'],heard=anchor['observed'],review=qc))
    put(TEMP/(name+'-edit.json'),{'source':src.name,'model':model,'sha256':ref['sha256'],'voice':batch['voice'],
                'threshold':round(threshold,3),'duration':len(pcm)/RATE,'lines':rows})
    print(name,len(rows),'lines',sum(bool(x['review']) for x in rows),'flagged',flush=True)
    for x in rows:
        if x['review']:print('  ',x['id'],x['review'],'at',x['cutAfter'],'heard',x['heard'][:93])
    return rows

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('names',nargs='*')
    ap.add_argument('--source',type=Path,default=VAULT)
    ap.add_argument('--model',choices=['base','small'],default='small')
    ap.add_argument('--transcribe',action='store_true')
    ap.add_argument('--align',action='store_true')
    ap.add_argument('--preview')
    ap.add_argument('--pack',action='store_true')
    ap.add_argument('--install',action='store_true')
    ap.add_argument('--force',action='store_true')
    args=ap.parse_args()
    batches={k:b for k,b in read(BASE/'speech-batches.json').items() if re.fullmatch(r'Tour[A-Za-z]+\d+',k)}
    cache=[]
    for name in args.names or batches:
        checked(name in batches,'unknown batch')
        src=args.source/(name+'.mp3')
        if not src.exists():
            if args.names:raise FileNotFoundError(src.name)
            print(name,'awaiting original',flush=True);continue
        if args.transcribe:transcribe(name,src,args.model,cache,args.force)
        if args.align:analyze(name,src,batches[name],args.model)
    if args.preview:preview(args,batches)
    if args.pack:pack(args.source,batches)
    if args.install:install()

def trimmed(a):
    db,th=envelope(a)
    use=np.flatnonzero(db>max(th,-48.))
    checked(len(use)>10,'missing greeting')
    return a[max(0,int(use[0])*STEP-round(.060*RATE)):min(len(a),int(use[-1]+1)*STEP+round(.125*RATE))].copy()

def level(a):
    db,_=envelope(a)
    p=db[db>np.percentile(db,99)-25.]
    checked(len(p)>8,'silent segment')
    return 10*math.log10(float(np.mean(10**(p/10)))+1e-15)

def polish(samples,reference):
    # Preserve the speaking rate. Short cosine ramps sit in each low-energy pad.
    x=samples.copy()
    db=level(x)
    delta=(reference-db)*.74
    gain=10**((-19.5-reference+max(-4.,min(4.,delta)))/20)
    x*=gain
    for edge,ms in [(x,29),(x[::-1],104)]:
        extent=int(ms*RATE/1000)
        edge[:extent]*=np.sin(np.linspace(0,math.pi*.5,extent,dtype=np.float32))**2
    mask=np.abs(x)>.68
    x[mask]=np.sign(x[mask])*(.68+.116*np.tanh((np.abs(x[mask])-.68)/.116))
    return x

def make_takes(master,batches,review=False):
    source=read(BASE/'scripts.json')
    known={alias:c['id'] for c in source['cues'] for alias in [c['id'],*c['aliases']]}
    banks,info={},{}
    checks=read(BASE/'approved-cuts.json') if (BASE/'approved-cuts.json').is_file() else {}
    for name,b in batches.items():
        key=b['voice'];p=master/(name+'.mp3');meta=TEMP/(name+'-edit.json')
        ref=read(meta)
        checked(digest(p)==ref['sha256'],'source mismatch '+name)
        checked([(x['id'],x['line']) for x in b['lines']]==[(x['id'],x['text']) for x in ref['lines']],'plan changed '+name)
        flagged=[x for x in ref['lines'] if x['review']]
        if flagged and not review:checked(checks.get(name)==digest(meta),'review edits before packing '+name)
        x=decode(p)
        baseline=level(x)
        for ordinal,row in enumerate(ref['lines']):
            ident=(key,known[row['id']])
            checked(ident not in banks, 'duplicate take '+str(ident))
            q=x[round(row['start']*RATE):round(row['end']*RATE)]
            checked(len(q)>RATE*.30,'short take '+row['id'])
            banks[ident]=(x,baseline)
            info[ident]=dict(batch=name,ordinal=ordinal,inSec=row['start'],outSec=row['end'],signature=ref['sha256'][:16])
    for key in sorted(set(read(BASE/'speech-banks.json').values())):
        for role in ('captain','pilot'):
            if review and (key not in {b['voice'] for b in batches.values()} or not (GREETINGS/(key.lower()+'-pa-'+role.capitalize()+'.wav')).exists()):continue
            ident=key,'welcome.'+role
            if ident in banks:continue
            p=GREETINGS/(key.lower()+'-pa-'+role.capitalize()+'.wav')
            x=trimmed(decode(p))
            banks[ident]=(x,level(x))
            info[ident]=dict(batch=p.name,inSec=0.,outSec=len(x)/RATE,signature=digest(p)[:16])
    return source,banks,info,known

def name_of(ship,role):
    checked(re.fullmatch('[a-z0-9]+',ship) and role in ('pilot','captain'),'invalid route')
    return 'command-tour-'+ship+('-pilot' if role=='pilot' else '')+'.mp3'

def tidy_edges(x):
    # Remove the previous line's residual ambience only at a real splice.
    # Inside an original take there are no cuts, gates or added pauses.
    db,_=envelope(x[:int(.58*RATE)])
    high=np.flatnonzero(db>max(-32.,np.max(db)-21))
    begin=min(int(.22*RATE),max(0,(int(high[0])-12)*STEP)) if len(high) else 0
    return begin

def assemble(r,source,voice,banks,known,info,used):
    segments=[];at=0;points=[];groups=[]
    for i,x in enumerate(r['steps']):
        c=source['cues'][x['cue']-1]
        checked(c['id']==known[x['id']],'mapping changed '+x['id'])
        k=voice,c['id']
        data=info[k];used.add(k)
        prev=groups[-1][-1][-1] if groups else None
        if not (prev and prev['batch']==data['batch'] and prev.get('ordinal',-2)+1==data.get('ordinal')):
            groups.append([])
        groups[-1].append((x,c,k,data))
    for g,parts in enumerate(groups):
        master,ref=banks[parts[0][2]]
        head=parts[0][3];tail=parts[-1][3]
        lo=round(head['inSec']*RATE);hi=round(tail['outSec']*RATE)
        if lo:lo+=tidy_edges(master[lo:hi])
        x=polish(master[lo:hi],ref)
        lead=55 if not g else 0
        if lead:segments.append(np.zeros(round(lead*RATE/1000),dtype=np.float32))
        segments.append(x)
        end=at+lead+math.ceil(len(x)*1000/RATE)
        for i,(step,entry,key,data) in enumerate(parts):
            start=at if not i else at+lead+round((data['inSec']-lo/RATE)*1000)
            if i+1<len(parts):
                nxt=parts[i+1][3]
                finish=at+lead+round((nxt['inSec']-lo/RATE)*1000)
            else:finish=end
            checked(finish-start>300,'too short '+key[1])
            points.append(dict(id=step['id'],startMs=start,endMs=finish,durationMs=finish-start,track=data,
                               deck=step['deck'],zh=entry['zh'],en=entry['en']))
        pause=round(parts[-1][0]['pauseSec']*1000) if g+1<len(groups) else 180
        padded=round((end-at-lead+pause)*RATE/1000)-len(x)
        segments.append(np.zeros(padded,dtype=np.float32))
        at=end+pause
    pcm=np.concatenate(segments)
    checked(len(pcm)==round(at*RATE/1000),'timing drift '+r['id'])
    return pcm,points

def pack(master,batches):
    source,banks,info,known=make_takes(master,batches)
    by_ship=read(BASE/'speech-banks.json')
    used=set()
    results={}
    TRACKS.mkdir(parents=True,exist_ok=True)
    for r in source['routes']:
        ship,role=r['ship'],r['role']
        voice=by_ship[ship]
        out=TRACKS/name_of(ship,role)
        pcm,points=assemble(r,source,voice,banks,known,info,used)
        signal=hashlib.sha256(pcm.astype('<f4').tobytes()).hexdigest()
        prev=out.with_suffix('.json')
        before=read(prev) if out.exists() and prev.exists() else {}
        if signal!=before.get('pcm') or before.get('sha256')!=digest(out):
            ff('-y','-f','f32le','-ar',RATE,'-ac',1,'-i','-','-map_metadata','-1','-codec:a','libmp3lame',
               '-b:a','56k','-ar',RATE,'-ac',1,'-write_xing',1,'-id3v2_version',0,out,data=pcm.astype('<f4').tobytes())
        dec=decode(out)
        checked(abs(len(pcm)-len(dec))<RATE*.006,'MP3 padding mismatch '+out.name)
        peak=float(np.max(np.abs(dec)))
        checked(peak<.987,'peak too high '+out.name)
        for c in points:
            i,j=[round(c[k]*RATE/1000) for k in ('startMs','endMs')]
            part=dec[i:j]
            corr=float(np.sum(part*pcm[i:j])/(np.linalg.norm(part)*np.linalg.norm(pcm[i:j])+1e-9))
            checked(corr>.87 and level(part)>-35.,'decoding mismatch '+out.name+' '+c['id'])
            c['pcmCorr']=round(corr,5)
        row=dict(voice=voice,ship=ship,role=role,file=out.name,sha256=digest(out),pcm=signal,bytes=out.stat().st_size,
                 durationMs=round(len(dec)*1000/RATE),peak=round(peak,5),level=round(level(dec),2),cues=points)
        put(prev,row)
        results[r['id']]=row
        print('OK',out.name,row['durationMs'],row['peak'],row['level'],flush=True)
    checked(set(banks)==used,'unused voice takes detected')
    checked(len(results)==54,'not all ship roles ready')
    put(BASE/'audio-build.json',dict(scriptSha256=digest(BASE/'scripts.json'),files=results))
    print(len(results),'roles',len(used),'distinct takes',sum(x['bytes'] for x in results.values()),'bytes')

def install():
    source=read(BASE/'scripts.json')
    recording=read(BASE/'audio-build.json')
    checked(recording['scriptSha256']==digest(BASE/'scripts.json'),'dialogue changed since edit')
    index={}; assets=[]
    for r in source['routes']:
        ship,role=r['ship'],r['role'];file=name_of(ship,role);p=TRACKS/file
        row=recording['files'][r['id']]
        checked(row['sha256']==digest(p) and row['file']==file,'invalid staged file '+file)
        checked([x['id'] for x in r['steps']]==[x['id'] for x in row['cues']],'cue mismatch '+file)
        index.setdefault(ship,{})[role]=[[q['startMs'],q['endMs']] for q in row['cues']]
        assets.append((p,V5/file))
    checked(len(index)==27 and len(assets)==54,'refusing partial installation')
    script=V5/'command-tour-lines.js'
    source_js=script.read_text(encoding='utf-8')
    insert='const recordings=/*TOUR_RECORDINGS*/'+json.dumps(index,separators=(',',':'))+'/*END_TOUR_RECORDINGS*/'
    replacement,n=re.subn(r'const recordings=/\*TOUR_RECORDINGS\*/.*?/\*END_TOUR_RECORDINGS\*/',insert,source_js)
    checked(n==1,'missing or duplicate recording markers')
    for src,dest in assets:
        if not dest.exists() or digest(src)!=digest(dest):
            dest.write_bytes(src.read_bytes())
    if replacement!=source_js:script.write_text(replacement,encoding='utf-8',newline='\n')
    print('Installed',len(assets),'local role tracks. Recheck application assembly and HTTP ranges.')


def preview(args,batches):
    '''Render one staged review audio file without touching the installation.'''
    source=read(BASE/'scripts.json')
    r=next((r for r in source['routes'] if r['id']==args.preview),None)
    checked(r is not None,'unknown preview route')
    voice=read(BASE/'speech-banks.json')[r['ship']]
    need={source['cues'][x['cue']-1]['id'] for x in r['steps']}
    names={k:b for k,b in batches.items() if b['voice']==voice and any(q['id'] in need for q in b['lines'])}
    source,banks,info,known=make_takes(args.source,names,review=True)
    pcm,pts=assemble(r,source,voice,banks,known,info,set())
    dest=BASE/'preview'
    dest.mkdir(parents=True,exist_ok=True)
    ff('-y','-f','f32le','-ar',RATE,'-ac',1,'-i','-','-c:a','pcm_s16le',dest/(r['id']+'.wav'),data=pcm.astype('<f4').tobytes())
    put(dest/(r['id']+'.json'),dict(ship=r['ship'],role=r['role'],cues=pts))
    print('Review:',r['id'],len(pts),'cues',len(pcm)/RATE,'s')

if __name__=='__main__':main()
