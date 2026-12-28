// The three optical curves from the 0.5 film. No video, audio, texture,
// network request or second renderer for different times of day.
export function daylight(d=new Date()){
 const clock=d.getHours()+d.getMinutes()/60+d.getSeconds()/3600+d.getMilliseconds()/3600000
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
 return smooth((clock-6)/2)*(1-smooth((clock-18)/2))
}
const vertex='#version 300 es\nout vec2 uv;void main(){vec2 a=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=vec2(a.x,1.-a.y);gl_Position=vec4(a*2.-1.,0.,1.);}'
const fragment=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform vec2 scale;
uniform float t,day,night,iris;
float sq(float x){return x*x;}
float fog(vec2 v){return exp2(-dot(v,v));}
void main(){
 vec2 xy=uv;
 // Adaptive dawn is lit by the same sweeping ice / copper rim as the trailer.
 float morning=day;
 float moon=1.-day;
 vec3 ice=mix(vec3(.59,.77,.98),vec3(.79,.65,1.),iris);
 vec3 top=mix(vec3(.42,.57,.72),vec3(.17,.10,.34),iris);
 vec3 rose=mix(vec3(.92,.72,.53),vec3(1.,.55,.78),iris);
 vec3 cold=mix(vec3(.024,.030,.042),vec3(.063,.041,.122),iris);
 vec3 bg=cold+mix(vec3(.066,.077,.094),vec3(.103,.084,.183),iris)*fog((xy-vec2(.55,.32))*vec2(1.75,1.42));
 float rim=fog((xy-vec2(.91+.12*sin(t),.19+.18*cos(t)))*vec2(2.1,2.22));
 float low=fog((xy-vec2(.06+.13*cos(t),1.06-.13*sin(t)))*vec2(1.98,2.6));
 vec3 sunset=vec3(.51,.268,.163)*night*4.*morning*moon;
 bg+=mix(vec3(.083,.094,.113),top*.35,max(iris,night))*rim+mix(vec3(.052,.070,.106),vec3(.13,.06,.18),iris)*low;
 vec3 sky=vec3(.680,.810,.903)+vec3(.113,.103,.091)*fog((xy-vec2(.13,.05))*2.55)
     +vec3(-.144,.042,.047)*rim+vec3(.135,.014,.013)*fog((xy-vec2(.83,.955))*3.88)
     +vec3(.015,-.036,.054)*low;
 bg=mix(bg,sky,morning)+sunset*fog((xy-vec2(.69,1.1))*vec2(2.3,3.13));
 for(int j=0;j<3;j++){
  float n=float(j);
  vec2 center=j==2?vec2(.275,1.387):vec2(.556+.135*n,.412+.086*n);
  vec2 p=(xy-center)*vec2(scale.x,1.);
  float phase=t+n*1.106;
  p-=vec2(.109*sin(phase)+.033*sin(t*2.+n),.061*cos(phase));
  float rot=.476+.095*n+.081*sin(t+.53*n);
  vec2 axis=vec2(cos(rot),sin(rot));
  vec2 v=vec2(dot(p,axis*vec2(1.,-1.))*(j==2?.66:.535+.111*n),dot(p,axis.yx));
  float r=length(v);
  vec2 cs=v/max(.0001,r);
  // Harmonics of the unit circle avoid a visible atan seam and keep the
  // position and the first derivative identical on either side of the loop.
  vec2 c2=vec2(cs.x*cs.x-cs.y*cs.y,2.*cs.x*cs.y);
  vec2 c3=vec2(dot(c2,cs*vec2(1.,-1.)),dot(c2,cs.yx));
  vec2 c4=vec2(c2.x*c2.x-c2.y*c2.y,2.*c2.x*c2.y);
  float u=t+n,rr=j==0?.493:j==1?.398:.84;
  float D=r-rr-.029*dot(c3,vec2(sin(u),cos(u)));
  if(abs(D)>.39)continue;
  float energy=sq(.5+.5*dot(c3,vec2(cos(t-n*2.4),sin(t-n*2.4))));
  float a=n+2.*t;
  float spot=.5+.5*dot(c4,vec2(sin(a),cos(a)));spot=sq(sq(sq(sq(spot))));
  float k=.17+.52*energy+.51*spot;
  float width=.055+.075*sq(dot(cs,vec2(sin(u),cos(u))));
  float z=D/width;
  vec3 base=mix(ice,rose,sq(dot(c2,vec2(cos(u),sin(u))))*(.27+.62*night+.51*iris));
  float vis=(.38+.62*smoothstep(0.,.76,xy.x))*(j==2?.7:1.);
  float belt=exp2(-sq(z+.24)*1.43);
  float thin=exp2(-sq(z-.044)*33.);
  float side=smoothstep(-.84,-.07,z)*(1.-smoothstep(-.04,.13,z));
  float sharp=(.08+.55*spot+.34*energy)*vis;
  float edge=exp2(-sq(D/max(.0012,scale.y)))+.28*exp2(-sq(D/.0059));
  vec3 ref=mix(base,vec3(.93,.98,1.),.12+.5*spot);
  vec3 dark=ref*(.16*belt+.142*thin)*k-bg*.55*side;
  vec3 bright=vec3(-.137,-.048,-.019)*belt*k+vec3(-.116,-.098,-.058)*side+ref*.143*thin*k;
  bg+=mix(dark,bright,morning)*vis;
  bg+=sharp*(edge*ref*.73+spot*vec3(.14,.16,.2)*exp2(-sq(D/.014)));
 }
 // Stable spatial dither across the two-hour ramp. No temporal noise.
 float stable=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
 color=vec4(bg+vec3(stable),1.);
}`
export function currentGlass(){
 const html=document.documentElement,el=document.createElement('canvas')
 el.className='sl-flow-field';el.ariaHidden='true'
 const quiet=matchMedia('(prefers-reduced-motion:reduce)'),contrast=matchMedia('(forced-colors:active)'),solid=matchMedia('(prefers-reduced-transparency:reduce)')
 let g,program,vars,raf=0,timer=0,step=-1,active=false,fail=false,limited=(navigator.hardwareConcurrency<=4||!!navigator.connection?.saveData),mode='',wasSkin='',previous=-1,ink=null,base=null,started=0,lastTime=0,queued=false
 const limitedDevice=limited
 const saving=()=>html.dataset.lowMemory==='on'
 const cycle=42000
 function init(){
  try{
   g=el.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power',preserveDrawingBuffer:false})
   if(!g)return false
   program=g.createProgram()
   for(const [type,source] of [[g.VERTEX_SHADER,vertex],[g.FRAGMENT_SHADER,fragment]]){
    const shader=g.createShader(type);g.shaderSource(shader,source);g.compileShader(shader)
    if(!g.getShaderParameter(shader,g.COMPILE_STATUS)){console.warn('Background shader:',g.getShaderInfoLog(shader));return false}
    g.attachShader(program,shader);g.deleteShader(shader)
   }
   g.linkProgram(program)
   if(!g.getProgramParameter(program,g.LINK_STATUS))return false
   g.useProgram(program);vars=Object.fromEntries(['scale','day','night','iris','t'].map(k=>[k,g.getUniformLocation(program,k)]))
   return true
  }catch{return false}
 }
 function frame(ms,clock=new Date()){
  if(!active)return
  const s=Math.min(limited?.59:1,devicePixelRatio,Math.sqrt((saving()?158000:limited?265000:695000)/Math.max(1,innerHeight*innerWidth)))
  const w=Math.max(2,Math.round(innerWidth*s)),h=Math.max(2,Math.round(innerHeight*s))
  if(el.width!==w||el.height!==h){el.width=w;el.height=h;g.viewport(0,0,w,h)}
  const target=mode==='auto'?daylight(clock):mode==='mist'?1:0
  const wanted=[target,+(mode==='auto'),+(mode==='violet')]
  if(!ink||quiet.matches||ms<lastTime){ink=wanted;started=-1;queued=false}
  if(queued){base=[...ink];started=ms;queued=false}
  const u=started<0?1:Math.max(0,Math.min(1,(ms-started)/1760)),blend=u*u*u*(10-15*u+6*u*u)
  ink=u===1?wanted:wanted.map((x,k)=>base[k]+(x-base[k])*blend)
  lastTime=ms
  const daylightNow=ink[0],mark=Math.round(daylightNow*4096)
  if(previous!==mark){
   previous=mark
   el.style.setProperty('--sl-day',String(mark/4096))
   if(mode==='auto')html.style.setProperty('--sl-dawn',String(mark/40.96)+'%')
  }
  g.uniform1f(vars.day,daylightNow);g.uniform1f(vars.night,ink[1]);g.uniform1f(vars.iris,ink[2])
  g.uniform1f(vars.t,Math.PI*2*((ms%cycle)/cycle))
  g.uniform2f(vars.scale,Math.max(1.08,Math.min(2.18,w/h)),1.05/h)
  g.drawArrays(g.TRIANGLES,0,3)
 }
 function run(now){
  if(!active||document.hidden)return
  if(!quiet.matches){
   if(step<0||now-step>=1000/(saving()?12:limited?15:24)){
    const dt=now-step
    step=step<0?now:now-dt%(1000/(saving()?12:limited?15:24))
    frame(now)
   }
   raf=requestAnimationFrame(run)
  }else{
   frame(3600)
   if(mode==='auto')timer=setTimeout(()=>run(performance.now()),15000)
  }
 }
 function sync(){
  cancelAnimationFrame(raf);clearTimeout(timer)
  if(mode&&mode!==html.dataset.glassChoice)queued=true
  mode=html.dataset.glassChoice;wasSkin=html.dataset.skin
  active=html.dataset.skin==='glass'&&mode!=='planet'&&!document.hidden&&!solid.matches&&!contrast.matches
  if(active&&saving()){
   // A static, themed backdrop needs no WebGL loop. Update the clock tint only.
   active=false;step=-1;previous=-1;ink=base=null;queued=false;started=-1
   if(mode==='auto'){
    html.style.setProperty('--sl-dawn',String(daylight()*100)+'%')
    timer=setTimeout(sync,30000)
   }
  }
  if(active&&!g&&!fail){document.body.prepend(el);fail=!init()}
  if(fail)active=false
  html.classList.toggle('sl-flow-on',active)
  el.hidden=!active;step=-1;previous=-1
  if(!active&&g&&saving()&&el.width>2){el.width=el.height=2}
  if(active)run(performance.now())
  else if(mode==='planet'||wasSkin!=='glass'){ink=null;queued=false}
 }
 el.addEventListener('webglcontextlost',e=>{e.preventDefault();fail=true;sync()})
 el.addEventListener('webglcontextrestored',()=>{g=null;fail=false;sync()})
 for(const mq of [quiet,contrast,solid])mq.addEventListener('change',sync)
 document.addEventListener('visibilitychange',sync)
 window.addEventListener('resize',sync)
 new MutationObserver(changes=>{
  const changed=changes.some(v=>v.attributeName==='data-low-memory')
  if(changed)limited=limitedDevice||saving()
  if(changed||mode!==html.dataset.glassChoice||wasSkin!==html.dataset.skin)sync()
 }).observe(html,{attributes:true,attributeFilter:['data-skin','data-glass-choice','data-low-memory']})
 limited=limitedDevice||saving()
 sync()
 return {frame,refresh:sync,cycle,lowPower(value){limited=!!value;sync()}}
}
