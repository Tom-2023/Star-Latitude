'use strict'
// A signature is a pair of side ribs, a rail trace and a train of markers.
// Coordinates live on a 108 x 284 gauge. Each family uses the original badge,
// colours and cockpit transition; no title or telemetry fields are fabricated.
const ShipPresence=(()=>{
 const tick=(x,y,w,h,n,dx,dy,slant=0)=>Array.from({length:n},(_,i)=>'M'+(x+i*dx)+' '+(y+i*dy)+'l'+w+' '+h+(slant?'h'+slant+'l-'+w+' -'+h+'Z':'')).join('')
 const arc=(x,y,r)=>'M'+(x-r)+' '+y+'a'+r+' '+r+' 0 1 0 '+(r*2)+' 0a'+r+' '+r+' 0 1 0 -'+(r*2)+' 0'
 const styles={
  // Optical rangefinder, long turbine, service loom and industrial latch.
  rsi:['M76 8H39L9 38V99L29 119V165L9 185V246L39 276H76','M94 19H44L21 42V92L42 113V171L21 192V242L44 265H94','M19 142L36 125L53 142L36 159Z'+tick(14,48,10,0,6,0,7)+tick(14,201,10,0,6,0,7)],
  orig:['M100 6Q-45 142 100 278','M97 25C16 75 16 209 97 259',arc(36,142,4)+arc(50,78,1.6)+arc(50,206,1.6)],
  misc:['M77 9H37Q14 9 14 32V252Q14 275 37 275H77','M88 23H46Q29 23 29 40V111Q29 125 42 125V159Q29 159 29 173V244Q29 261 46 261H88',tick(7,94,11,0,13,0,8)+arc(42,142,9)],
  drak:['M69 16H14V85H34V199H14V268H69','M62 25H24V72H47V212H24V259H62','M6 38H40M6 246H40'+tick(11,89,16,8,9,0,12,6)],
  // Armoured comb, Aegis iris, Crusader shuttle threshold.
  anvl:['M99 24H37L12 49V235L37 260H99','M84 39H47L26 60V97L41 112V172L26 187V224L47 245H84',tick(7,68,25,0,4,0,7)+tick(7,196,25,0,4,0,7)+'M22 117V167M10 129H30V155H10Z'],
  aegs:['M79 8L19 42V213L79 276','M73 25L32 48V209L73 257','M55 74V210M12 101H55M12 185H55'+arc(55,143,20)+tick(34,109,6,0,10,0,7)],
  crus:['M21 27L75 11L42 76V208L75 273L21 257','M14 57L28 98V186L14 227','M16 141H65L39 122H29M16 146H65L39 165H29'],
  // Port gantry, survey compass, runner chevrons and Banu trade links.
  argo:['M67 17H9V267H67','M77 36H31V79H16V205H31V248H77',tick(15,91,20,0,9,0,12)+'M26 20V47M26 264V237M50 120H66V164H50Z'],
  cnou:['M64 10L12 82V202L64 274','M74 39L38 90V194L74 245','M12 142L40 113L65 142L40 171Z'+arc(40,142,8)+'M6 142H76'],
  mrai:['M101 2L24 122L47 142L24 162L101 282','M100 39L43 121L68 142L43 163L100 245','M17 117L40 142L17 167M6 117L29 142L6 167'],
  banu:['M72 15C-75 91 134 189 14 222Q41 247 72 265','M70 265C-75 189 134 91 14 58Q41 33 70 15',arc(43,142,19)+arc(43,142,10)],
  espr:['M78 14L17 97L42 142L17 187L78 270','M100 24Q-14 142 100 260','M6 54L42 67L21 81ZM6 230L42 217L21 203Z'+arc(33,142,6)],
  gama:['M68 10L8 83L26 112V172L8 201L68 274','M67 30L22 84L45 121V163L22 200L67 254','M47 142L67 120L85 142L67 164ZM10 142H40M66 98V114M66 170V186'],
  // Mining chip, racing lines, wheel tread, Xi'an resonator, patched hull, Vanduul teeth.
  grin:['M74 6H14V110L30 126V158L14 174V278H74','M63 27H31V102L45 116V168L31 182V257H63','M24 142L37 120H61L74 142L61 164H37Z'+tick(14,35,16,0,5,0,13)+tick(14,197,16,0,5,0,13)],
  krig:['M87 8L12 129V155L87 276','M100 37L30 137V147L100 247','M76 93L46 142L76 191M65 142H96'],
  tmbl:['M65 19H14V265H65','M74 28H52V256H74',tick(12,41,25,10,10,0,20,6)],
  xnaa:['M86 12C-26 43 -26 241 86 272','M86 33Q-26 142 86 251','M66 66Q20 142 66 218'+arc(33,142,9)+arc(33,142,16)],
  grey:['M86 12H41V54H12V193H22V272H94','M98 26H56V67H29V168L49 188V245H98','M6 97H48M6 106H32M6 113H56M39 226H88M18 239H75'],
  vncl:['M97 4L12 97L26 142L12 187L97 280','M99 55L41 122L73 142L41 162L99 229','M10 50L41 83L78 28M10 234L41 201L78 256M31 106L9 142L31 178']
 }
 function recognised(maker){return Object.hasOwn(styles,maker)}
 function bands(key){
  if(!recognised(key))return ''
  const [outline,trace,ticks]=styles[key]
  const art=`<svg viewBox="0 0 108 284" fill="none" stroke="currentColor" stroke-linecap="round" preserveAspectRatio="xMinYMid meet" aria-hidden="true"><path d="${outline}" stroke-width=".95"/><path d="${trace}" stroke-width="2" pathLength="1"/><path d="${ticks}" stroke-width="1.25"/></svg>`
  return art+art
 }
 function mount(host,face,job,greet,rails,footer){
  const wings=document.createElement('div')
  wings.className='sl-ribs'
  wings.setAttribute('aria-hidden','true')
  host.prepend(wings)
  let maker='',observer=null
  function fit(){
   if(host.hidden||(!host.offsetWidth||!host.offsetHeight))return
   // The freighter corridor has its own wall coordinates. Reposition its text
   // in the camera projection, never by scaling the entire full-screen layer.
   const wall=host.dataset.cabin==='wall'
   face.style.removeProperty('scale');face.style.removeProperty('translate')
   const bounds=host.getBoundingClientRect()
   const margin=Math.max(6,bounds.height*.022)
   const top=job.hidden?bounds.top+margin:job.getBoundingClientRect().bottom+margin
   const bottom=greet.hidden?bounds.bottom-margin:greet.getBoundingClientRect().top-margin
   const area=face.getBoundingClientRect()
   if(!(area.height>0&&bottom>top))return
   const currentScale=area.height/face.offsetHeight
   const height=currentScale*Math.max(face.offsetHeight,rails.offsetTop+rails.offsetHeight,footer.offsetTop+footer.offsetHeight)
   const scale=Math.min(1,(bottom-top)/Math.max(1,height))
   const y=area.y+area.height*.5*(1-scale)
   const offset=Math.max(top-y,Math.min(0,bottom-y-height*scale))
   if(scale<.998)face.style.scale=scale.toFixed(4)
   if(Math.abs(offset)>.3)face.style.translate='0 '+offset.toFixed(2)+'px'
   if(wall&&scale<.998)face.style.transformOrigin='0 50%'
  }
  function begin(key,read){
   const same=maker===key
   maker=key
   wings.hidden=host.dataset.release==='classic'||!recognised(key)||host.dataset.mx==='true'||host.dataset.cabin==='wall'
   if(!same)wings.innerHTML=bands(key)
   wings.style.setProperty('--sl-sweep',Math.max(440,read)+'ms')
   fit()
   if(typeof ResizeObserver!=='undefined'){
    observer??=new ResizeObserver(fit)
    observer.observe(host)
    if(!greet.hidden)observer.observe(greet)
    if(!job.hidden)observer.observe(job)
    observer.observe(face)
   }
  }
  function stop(){
   observer?.disconnect()
   face.style.removeProperty('translate');face.style.removeProperty('scale')
   face.style.removeProperty('transform-origin')
  }
  return {begin,stop,fit}
 }
 return {recognised,bands,mount}
})()
