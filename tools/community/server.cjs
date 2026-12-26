'use strict'
// Local test origin only. No forwarding, asset fetches, microphone, game or user profile access.
// The distribution client owns the public work format. This service owns identity and state.
const fs=require('node:fs')
const path=require('node:path')
const os=require('node:os')
const http=require('node:http')
const {createHash,randomBytes}=require('node:crypto')
const {DatabaseSync}=require('node:sqlite')
const {TextDecoder}=require('node:util')

const HOST='127.0.0.1', PORT=42907, BODY=3*1024*1024
const ID=/^[0-9a-f]{32}$/
const TOKEN=/^[a-zA-Z0-9._~+/-]{1,256}={0,2}$/
const defaults={bytes:64*1024*1024,works:1000,reads:240,writes:60}
class PublicError extends Error {
 constructor(status,code){super(code);this.status=status}
}
const fail=(status,code)=>{throw new PublicError(status,code)}
const short=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n&&!/[\u0000-\u001f\u007f]/u.test(v)
const hash=name=>createHash('sha256').update('StarLatitude/Workshop/owner/v1\0').update(name).digest('hex')
function accounts(auth){
 if(!(auth instanceof Map)||!auth.size||auth.size>128)throw Error('accounts')
 const list=new Map()
 for(const [token,name] of auth){
  if(typeof token!=='string'||!TOKEN.test(token)||!short(name,64)||name.trim()!==name)throw Error('accounts')
  list.set(token,hash(name.normalize('NFC')))
 }
 return list
}
function bounds(options){
 const result={...defaults}
 for(const [k,n] of Object.entries(options||{})){
  if(!Object.hasOwn(defaults,k)||!Number.isSafeInteger(n)||n<1||n>defaults[k])throw Error('limits')
  result[k]=n
 }
 return result
}
function directory(folder){
 fs.mkdirSync(folder,{recursive:true,mode:0o700})
 const stat=fs.lstatSync(folder)
 if(!stat.isDirectory()||stat.isSymbolicLink())throw Error('invalid directory')
}
function regular(file){
 let stat
 try{stat=fs.lstatSync(file)}catch(e){if(e.code==='ENOENT')return false;throw e}
 if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1)throw Error('invalid file')
 return stat
}
function storage(folder,limits){
 directory(folder)
 const file=path.join(folder,'publications-v1.sqlite')
 for(const suffix of ['-wal','-shm','-journal'])regular(file+suffix)
 if(!regular(file))fs.closeSync(fs.openSync(file,'wx',0o600))
 const db=new DatabaseSync(file,{allowExtension:false,enableDoubleQuotedStringLiterals:false})
 try{
  const version=db.prepare('PRAGMA user_version').get().user_version
  if(version!==0&&version!==1)throw Error('unexpected schema')
  db.exec('PRAGMA busy_timeout=1000; PRAGMA trusted_schema=OFF; PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON; PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL; PRAGMA max_page_count=32768;')
  if(!version){
   // Do not repurpose another database placed at our expected location.
   if(db.prepare("SELECT 1 FROM sqlite_schema WHERE name NOT LIKE 'sqlite_%' LIMIT 1").get())throw Error('unexpected schema')
   db.exec(`BEGIN IMMEDIATE;
    CREATE TABLE catalog(singleton INTEGER PRIMARY KEY CHECK(singleton=1),revision INTEGER NOT NULL) STRICT;
    INSERT INTO catalog VALUES(1,0);
    CREATE TABLE works(
      id TEXT PRIMARY KEY,title TEXT NOT NULL,author TEXT NOT NULL,kind TEXT NOT NULL,
      owner TEXT NOT NULL,updated INTEGER NOT NULL,body TEXT NOT NULL,bytes INTEGER NOT NULL
    ) STRICT;
    CREATE INDEX recent ON works(updated DESC);
    CREATE TABLE votes(id TEXT NOT NULL REFERENCES works(id) ON DELETE CASCADE,
      actor TEXT NOT NULL,PRIMARY KEY(id,actor)) STRICT, WITHOUT ROWID;
    PRAGMA user_version=1;
    COMMIT;`)
  }
  const sql=q=>db.prepare(q)
  const edition=sql('SELECT revision FROM catalog WHERE singleton=1')
  const bump=sql('UPDATE catalog SET revision=revision+1 WHERE singleton=1')
  if(!Number.isSafeInteger(edition.get()?.revision))throw Error('invalid catalog')
  const browse=sql(`SELECT w.id,w.title,w.author,w.kind,w.updated,w.owner=? AS mine,
       (SELECT COUNT(*) FROM votes v WHERE v.id=w.id) AS likes,
       EXISTS(SELECT 1 FROM votes v WHERE v.id=w.id AND v.actor=?) AS liked
       FROM works w ORDER BY w.updated DESC LIMIT 100`)
  const owner=sql('SELECT owner FROM works WHERE id=?')
  const read=sql('SELECT body FROM works WHERE id=?')
  const measure=sql('SELECT COUNT(*) AS n,COALESCE(SUM(bytes),0) AS bytes,COALESCE(MAX(updated),0) AS stamp FROM works')
  const insert=sql('INSERT INTO works(id,title,author,kind,owner,updated,body,bytes) VALUES(?,?,?,?,?,?,?,?)')
  const remove=sql('DELETE FROM works WHERE id=?')
  const like=sql('INSERT OR IGNORE INTO votes VALUES(?,?)')
  const unlike=sql('DELETE FROM votes WHERE id=? AND actor=?')
  const count=sql('SELECT COUNT(*) AS n FROM votes WHERE id=?')
  function transaction(write,fn){
   db.exec(write?'BEGIN IMMEDIATE':'BEGIN')
   try{const result=fn();db.exec('COMMIT');return result}
   catch(error){try{db.exec('ROLLBACK')}catch{}throw error}
  }
  return {
   list(actor){
    return transaction(false,()=>({
     revision:edition.get().revision,
     items:browse.all(actor,actor).map(row=>({...row,mine:!!row.mine,liked:!!row.liked}))
    }))
   },
   publish(actor,doc,body){
    return transaction(true,()=>{
     if(owner.get(doc.id))fail(409,'duplicate')
     // A public parent is authoritative for its attribution and remix grant.
     // Unknown private parents cannot be looked up on this independent origin.
     if(doc.sourceId){
      const found=read.get(doc.sourceId)
      if(found){
       const parent=JSON.parse(found.body)
       if(parent.allowRemix!==true)fail(403,'remix')
       if(parent.sourceId||doc.sourceAuthor!==parent.author)fail(422,'attribution')
      }
     }
     const info=measure.get(),size=Buffer.byteLength(body)
     if(info.n>=limits.works||size+info.bytes>limits.bytes)fail(507,'quota')
     const stamp=Math.max(Date.now(),info.stamp+1)
     insert.run(doc.id,doc.title,doc.author,doc.kind,actor,stamp,body,size)
     bump.run()
     return {work:doc}
    })
   },
   read(id){
    const item=read.get(id)
    if(!item)fail(404,'missing')
    return JSON.parse(item.body)
   },
   vote(actor,id,liked){
    return transaction(true,()=>{
     if(!owner.get(id))fail(404,'missing')
     if((liked?like:unlike).run(id,actor).changes)bump.run()
     return {likes:count.get(id).n,liked}
    })
   },
   remove(actor,id){
    return transaction(true,()=>{
     const entry=owner.get(id)
     if(!entry)fail(404,'missing')
     if(entry.owner!==actor)fail(403,'author')
     remove.run(id);bump.run()
     return {ok:true}
    })
   },
   close:()=>db.close()
  }
 }catch(error){db.close();throw error}
}
function clean(validate,doc){
 let body,work
 try{
  body=JSON.stringify(validate(doc))
  work=JSON.parse(body)
 }catch{fail(422,'format')}
 if(!work||Array.isArray(work)||typeof work.id!=='string'||!ID.test(work.id)||
  !short(work.title,256)||!short(work.author,128)||!['story','sound'].includes(work.kind))fail(422,'format')
 // No user-supplied account, authority or server-managed state in returned metadata.
 for(const name of ['token','owner','account','authorization','password','apiKey','mine','likes','liked','__proto__']){
  if(Object.hasOwn(work,name))fail(422,'format')
 }
 if(Buffer.byteLength(body)>BODY)fail(413,'size')
 return {work,body}
}
async function payload(req,cap){
 const type=req.headers['content-type']||''
 if(!/^application\/json(?:\s*;\s*charset\s*=\s*"?utf-8"?)?$/i.test(type)||req.headers['content-encoding'])fail(415,'json')
 if(Number(req.headers['content-length'])>cap)fail(413,'size')
 let size=0
 const chunks=[]
 // Keep the socket open until an oversized chunked body receives its 413.
 for await(const chunk of req.iterator({destroyOnReturn:false})){
  size+=chunk.length
  if(size>cap)fail(413,'size')
  chunks.push(chunk)
 }
 if(!req.complete)fail(400,'body')
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)))}
 catch{fail(400,'body')}
}
function send(res,status,value){
 if(res.destroyed||res.writableEnded)return
 const data=JSON.stringify(value)
 const headers={'Content-Type':'application/json; charset=utf-8','Content-Length':Buffer.byteLength(data),
  'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin',
  'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"}
 // Node closes a connection with unread bytes using a reset on Windows.
 // Drain a rejected upload without retaining it so the client sees the status.
 if(status>=400){if(res.req.complete)headers.Connection='close';else res.req.resume()}
 if(status===401)headers['WWW-Authenticate']='Bearer'
 if(status===429)headers['Retry-After']='60'
 res.writeHead(status,headers);res.end(data)
}
function create({dir,port=0,validate,auth,limits:options}={}){
 if(typeof dir!=='string'||!dir.trim()||!Number.isInteger(port)||port<0||port>65535||typeof validate!=='function')throw Error('config')
 const folder=path.resolve(dir),identities=accounts(auth),limits=bounds(options)
 const rates=new Map()
 let current=null
 function charge(key,limit){
  const now=Date.now(),slot=rates.get(key)
  if(!slot||now-slot.at>=60000)rates.set(key,{at:now,n:1})
  else if(++slot.n>limit)fail(429,'rate')
 }
 async function request(session,req,res){
  if(req.socket.remoteAddress!==HOST||req.headers.host!==session.host||
     req.headersDistinct.host?.length!==1||req.headers.origin!==undefined||req.headers['x-forwarded-for']!==undefined)fail(403,'source')
  const token=/^Bearer ([^ ]+)$/i.exec(req.headers.authorization||'')?.[1]
  const actor=identities.get(token)
  if(!actor||req.headersDistinct.authorization?.length!==1){charge('anonymous',60);fail(401,'auth')}
  const write=req.method!=='GET'
  charge(actor+(write?'w':'r'),write?limits.writes:limits.reads)
  if(req.headers.expect)fail(417,'expectation')
  const route=/^\/v1\/works(?:\/([0-9a-f]{32})(\/like)?)?$/.exec(req.url)
  if(!route)fail(404,'route')
  const [,id,vote]=route,db=session.db
  if(!['GET','POST','DELETE'].includes(req.method))fail(405,'method')
  if(req.method!=='POST'&&(Number(req.headers['content-length'])>0||req.headers['transfer-encoding']))fail(400,'body')
  if(!vote&&req.method==='GET'){
   if(!id)return send(res,200,db.list(actor))
   const {work}=clean(validate,db.read(id))
   if(work.id!==id)fail(500,'storage')
   return send(res,200,{work})
  }
  if(!vote&&id&&req.method==='DELETE')return send(res,200,db.remove(actor,id))
  if(req.method!=='POST'||(id&&!vote))fail(405,'method')
  if(session.pending>=8)fail(429,'busy')
  let doc
  session.pending++
  try{doc=await payload(req,vote?128:BODY)}finally{session.pending--}
  if(current!==session||session.closing||res.destroyed)fail(503,'closed')
  if(vote){
   if(!doc||Object.keys(doc).length!==1||typeof doc.liked!=='boolean')fail(400,'liked')
   return send(res,200,db.vote(actor,id,doc.liked))
  }
  const {work,body}=clean(validate,doc)
  return send(res,201,db.publish(actor,work,body))
 }
 async function start(){
  if(current)return current.startup
  const session={db:storage(folder,limits),pending:0,closing:false}
  const handle=(req,res)=>{
   request(session,req,res).catch(error=>{
    if(error instanceof PublicError)send(res,error.status,{error:error.message})
    else send(res,500,{error:'storage'})
   })
  }
  const server=http.createServer({maxHeaderSize:8192,requestTimeout:15000,headersTimeout:5000,keepAliveTimeout:2500,
    connectionsCheckingInterval:1000},handle)
  server.maxConnections=24
  server.on('checkContinue',handle)
  server.on('checkExpectation',handle)
  current=session
  session.server=server
  session.startup=new Promise((resolve,reject)=>{
   const onError=err=>{current=null;session.db.close();reject(err)}
   server.once('error',onError)
   server.listen(port,HOST,()=>{
    server.off('error',onError)
    session.host=HOST+':'+server.address().port
    resolve('http://'+session.host)
   })
  })
  return session.startup
 }
 async function close(){
  const session=current
  if(!session)return
  if(session.closing)return session.closing
  session.closing=(async()=>{
   try{await session.startup}catch{return}
   await new Promise(resolve=>{session.server.close(resolve);session.server.closeAllConnections()})
   try{session.db.close()}finally{current=null;rates.clear()}
  })()
  return session.closing
 }
 return {start,close}
}
async function cli(args){
 const init=args[0]==='--init'
 if(init)args=args.slice(1)
 if(args.length&&(args.length!==2||args[0]!=='--config'||!args[1]))throw Error('command')
 const home=process.env.LOCALAPPDATA||process.env.XDG_CONFIG_HOME||path.join(os.homedir(),'.config')
 const file=args.length?path.resolve(args[1]):path.join(home,'StarLatitude-Community','config.json')
 const folder=path.dirname(file)
 if(init){
  directory(folder)
  const accounts=['author-a','author-b'].map(name=>({name,token:randomBytes(32).toString('hex')}))
  fs.writeFileSync(file,JSON.stringify({port:PORT,accounts},null,2)+'\n',{flag:'wx',mode:0o600})
  console.log('Created local config:',file)
  return
 }
 const stat=regular(file)
 if(!stat||stat.size>65536||(process.platform!=='win32'&&(stat.mode&0o077)))throw Error('config')
 const data=JSON.parse(fs.readFileSync(file,'utf8'))
 if(!Array.isArray(data?.accounts)||!Number.isInteger(data.port)||!data.port||
    data.accounts.some(row=>typeof row?.token!=='string'||row.token.length<32))throw Error('config')
 const auth=new Map(data.accounts.map(row=>[row.token,row.name]))
 if(auth.size!==data.accounts.length)throw Error('accounts')
 const {validate}=require('../../star-big-title-0.3.0/src/workshop-format.cjs')
 const app=create({dir:path.join(folder,'data'),port:data.port,auth,validate})
 const base=await app.start()
 console.log('Local workshop:',base)
 const stop=()=>app.close().catch(()=>{process.exitCode=1})
 process.once('SIGINT',stop)
 process.once('SIGTERM',stop)
}
if(require.main===module)cli(process.argv.slice(2)).catch(()=>{
 console.error('Startup failed. Check --config, private account file, format module, database and free local port.')
 process.exitCode=1
})
module.exports={create}
