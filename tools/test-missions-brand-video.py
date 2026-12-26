# Local QA montage. Each panel is shown at native size. No cropping or retiming.
from pathlib import Path
import subprocess as sp, os, sys
q=Path(os.environ.get('SL_MISSIONS_OUT','out/qa1226/mission-brand-050')).resolve()
os.chdir(q)
cases=[('orig','engineer','工程师','起源跃动  ·  600i 探索','双弧定位  /  厂徽与船名归位'),('crus','gunner','炮手','十字军工业  ·  C1 星灵','穿梭通道  /  舰徽归位'),('rsi','captain','舰长','罗伯茨太空工业  ·  北极星','中心菱标  /  舰徽归位'),('aegs','captain','舰长','圣盾动力  ·  伊德里斯 M','分片  /  舰徽归位'),('gama','gunner','炮手','盖塔克制造  ·  锐伦','六角折面  /  舰徽归位')]
def run(*args):
 sp.run(['ffmpeg','-hide_banner','-loglevel','error','-y',*map(str,args)],check=True)
def font(x,y,text,size=24,color='e9eff5',bold=True):
 # backslash escaping in ffmpeg's filter graph is independent of PS quoting.
 f="C\\:/Windows/Fonts/msyh"+('bd' if bold else '')+'.ttc'
 return f"drawtext=fontfile='{f}':text='{text}':fontcolor=0x{color}:fontsize={size}:x={x}:y={y}"
def line(x,y,w,h,c):return f'drawbox=x={x}:y={y}:w={w}:h={h}:color=0x{c}:t=fill'
def mk(inputs,sz,at,notes,name,times,fs=[],time=None):
 args=[];graph=[f'color=c=0x0a1520:s={sz}:r=25[base]'];prev='base'
 for i,(file,(x,y)) in enumerate(zip(inputs,at)):
  args+=['-i',file]
  graph.append(f'[{i}:v]'+((fs[i]+',') if i<len(fs) and fs[i] else '')+f'setsar=1[p{i}]')
  graph.append(f'[{prev}][p{i}]overlay=x={x}:y={y}:shortest=1[o{i}]')
  prev=f'o{i}'
 graph.append('['+prev+']'+','.join(notes)+',format=yuv420p[v]')
 run(*args,'-filter_complex',';'.join(graph),'-map','[v]','-an',*(['-t',time] if time else []),'-c:v','libx264','-threads','4','-preset','veryfast','-crf','15','-movflags','faststart',name+'.mp4')
 for label,n in times:
  run('-ss',n,'-i',name+'.mp4','-frames:v','1','-q:v','2',name+'-'+label+'.jpg')
if __name__=='__main__':
 if 'origin' in sys.argv or len(sys.argv)==1:
  notes=[font(40,23,'起源跃动   /   600i 探索    +    工程师',28),font(888,29,'390 × 844      首次登舰      4.75 秒',18,'8dabc4',False)]
  for x,s in zip([40,445,850],['0.4.11    发行原版','已审样片    徽标归位','0.5.0    RC1 实包']):
   notes += [line(x,69,390,2,'66ddca'),font(x,88,s,21,'84dbc9')]
  notes += [font(40,997,'按首次登舰对齐     ·     中间取自已审原录像第 26 帧起     ·     两侧为本地双版本逐帧回放',18,'a9bfd1',False)]
  mk(['orig-engineer-411-390.mp4','../ship-600i-final-phone.mp4','orig-engineer-050-390.mp4'],'1280x1040',[(40,130),(445,130),(850,130)],notes,'origin-approval',[('welcome',2.0),('move',3.32)],['','trim=start_frame=26,setpts=PTS-STARTPTS,fps=25',''],5.28)
 if 'grid' in sys.argv or len(sys.argv)==1:
  files=[]
  for i,(key,role,zh,title,action) in enumerate(cases):
   n=[font(32,17,f'0{i+1}    /    {title}',29),font(1630,20,'926 × 428    /    首次登舰',20,'94afbf',False),line(32,62,1856,1,'365064')]
   for x,ver,c in [(32,'0.4.11    发行原版','aec6d5'),(962,'0.5.0    RC1','73e4ce')]:
    for y,label in [(75,'驾驶员'),(559,zh)]:
     n += [line(x,y+2,4,20,c),font(x+15,y,ver,22,c),font(x+754,y,label,21,c)]
   n += [font(32,1044,'星纬     /     厂商启动对照',18,'6a8fa7'),font(965,1044,'左、右同船同席位   ·   以首次实际登舰画面为起点   ·   模拟遥测',18,'a4bbce',False)]
   name=key+'-comparison'
   mk([f'{key}-{j}-{ver}-926.mp4' for j in ('pilot',role) for ver in ('411','050')],'1920x1080',[(32,112),(962,112),(32,596),(962,596)],n,name,[('read',1.88),('move',[3.26,3.16,3.23,5.68,3.14][i])])
   files.append(name+'.mp4')
  Path('panels.txt').write_text('\n'.join("file '"+x+"'" for x in files)+'\n',encoding='utf8')
  run('-f','concat','-safe','1','-i','panels.txt','-an','-c','copy','-movflags','faststart','brands-411-050.mp4')
if __name__=='__main__' and ('return' in sys.argv or 'crus' in sys.argv or 'rsi' in sys.argv):
 items=[('aegs','captain','舰长','圣盾动力   /   伊德里斯 M','舱壁分片',5.69),('mrai','gunner','炮手','未来   /   守护者 MX','蜂巢快门',3.84),('drak','engineer','工程师','德雷克   /   铁甲突袭','顶层 CRT   +   扫屏',4.16),('orig','engineer','工程师','起源跃动   /   600i 探索','默认旧版   ·   新版可选',3.23),('crus','gunner','炮手','十字军   /   C1 星灵','炮手深蓝切角底牌',1.88)]
 if 'rsi' in sys.argv:items=[('rsi','captain','舰长','罗伯茨航天工业   /   北极星','保留新版欢迎框   ·   还原旧版厂徽运动',3.11)]
 filelist=[]
 for i,(key,role,zh,title,action,sample) in enumerate(items):
  if 'crus' in sys.argv:
   if key!='crus':continue
   i=0;action='炮手   /   右侧徽标   +   穿梭舱门';sample=3.42
  n=[font(32,15,f'0{i+1}    /    {title}',31),font(971,22,action,25,'afd0db'),font(2460,20,'926 × 428    逐帧对照',24,'94afbf',False),line(32,62,2814,1,'365064')]
  for x,ver,c in [(32,'0.4.11    发行原版','abc2d0'),(976,'0.5.0    '+('可选新版' if key=='orig' else '调整前'),'efe0b4'),(1920,'0.5.0    '+('默认旧版' if key=='orig' else '调整后'),'73e4ce')]:
   for y,label in [(75,'驾驶员'),(559,zh)]:
    n += [line(x,y+1,4,23,c),font(x+15,y,ver,23,c),font(x+784,y,label,23,c)]
  n+=[font(32,1044,'星纬     /     厂商首次登舰',20,'88aabe'),font(1920,1044,'同船同席位   ·   共用分片顺序及入场时长   ·   模拟遥测',20,'a4bbce',False)]
  name=key+'-return'
  mk([f'{key}-{j}-{ver}-926.mp4' for j in ('pilot',role) for ver in ('411','carry' if key=='orig' else '050','fixed')],'2880x1080',[(32,112),(976,112),(1920,112),(32,596),(976,596),(1920,596)],n,name,[('read',1.88),('move',sample)])
  filelist.append(name+'.mp4')
 if "crus" in sys.argv or "rsi" in sys.argv:sys.exit(0)
 for suffix,subset in [('three',filelist[:3]),('other',filelist[3:]),('all',filelist)]:
  name='return-'+suffix
  Path(name+'.txt').write_text('\n'.join("file '"+x+"'" for x in subset)+'\n',encoding='utf8')
  run('-f','concat','-safe','1','-i',name+'.txt','-an','-c','copy','-movflags','faststart',name+'.mp4')
