'use strict'
// Generate unrelated bytes at the native QR's normal length. No real invitation,
// certificate, phone or external URL. Simulate different centered camera distances.
const {spawnSync}=require('node:child_process')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {randomBytes}=require('node:crypto')
const QRCode=require(process.cwd()+'/MERIDIAN-1.2/app/node_modules/qrcode-terminal/vendor/QRCode')
const a=path.resolve('Android-Star-Latitude')
const src=path.join(a,'src/dev/starlatitude/companion')
const base=path.resolve('out/qa1226/continuation/phone-mic/native-scan-beta10')
const zxing=process.env.ZXING_CORE
const java=name=>path.join(process.env.JAVA_HOME,'bin',name+'.exe')
const test=String.raw`package dev.starlatitude.companion;
import java.io.DataInputStream;
public final class MicScanTest {
 public static void main(String[] args)throws Exception {
  DataInputStream in=new DataInputStream(System.in);
  int trials=in.readInt(),anyFailures=0,single=0;
  final String unused="";
  for(int i=0;i<trials;i++){
   String want=in.readUTF();
   boolean standard=want.startsWith("http://");String origin=standard?LocalPair.origin(want):"http://"+want.split("[|]")[1]+":42880";int n=in.readUnsignedByte();
   byte[] matrix=new byte[n*n];in.readFully(matrix);
   int good=0;
   for(int rot=0;rot<4;rot++)for(int step:new int[]{6,5,8,7}){
    int size=(n+8)*step;
    byte[] img=new byte[size*size];
    java.util.Arrays.fill(img,(byte)255);
    for(int y=0;y<size-step*8;y++)for(int x=0;x<size-step*8;x++){
     int u=x/step,v=y/step;for(int k=0;k<rot;k++){int t=u;u=v;v=n-1-t;}if(matrix[v*n+u]!=0)img[(y+step*4)*size+x+step*4]=0;
    }
    String qr=ScanFrame.decodeSquare(img,size);
    if(qr!=null&&!qr.equals(want))throw new AssertionError("Wrong QR content");
    if(qr!=null&&(standard?NativeMic.scan(qr)!=null:MicTicket.parse(qr,origin)!=null))good++;
    if(qr==null)single++;
   }
   if(good==0)anyFailures++;
  }
  System.out.println(trials+" "+single+" "+anyFailures);
 }
}
`
fs.mkdirSync(base,{recursive:true})
const file=path.join(base,'MicScanTest.java')
fs.writeFileSync(file,test)
const options={cwd:base,windowsHide:true,timeout:200000}
const compile=spawnSync(java('javac'),['--release','11','-d',base,'-cp',zxing,
 ...['LocalPair.java','MicTicket.java','ScanFrame.java','NativeMic.java'].map(p=>path.join(src,p)),file],options)
assert.equal(compile.status,0)
const {makeReadableQr}=require(process.cwd()+'/MERIDIAN-1.2/app/src/phone-mic.cjs')
const n=2048,head=Buffer.alloc(4),input=[head]
head.writeInt32BE(n)
for(let i=0;i<n;i++){
 const qr=new QRCode(-1,0)
 const want=i%8<4?('http://'+['192.168.79.71','192.168.123.123','10.0.1.2','172.31.65.70'][i%4]+':42880/#pair='+randomBytes(24).toString('base64url')):['SLMIC1',['192.168.79.71','192.168.123.123','10.0.1.2','172.31.65.70'][i%4],'42880',50112+i,i%2?'A':'T',randomBytes(24).toString('base64url'),randomBytes(32).toString('base64url')].join('|')
 qr.addData(want);makeReadableQr(qr)
 const len=Buffer.alloc(2);len.writeUInt16BE(want.length)
 input.push(len,Buffer.from(want),Buffer.from([qr.modules.length]),Buffer.from(qr.modules.flat().map(Number)))
}
const result=spawnSync(java('java'),['-cp',[base,zxing].join(path.delimiter),'dev.starlatitude.companion.MicScanTest'],{...options,input:Buffer.concat(input)})
assert.equal(result.status,0)
const [trials,missedFirst,missedAll]=result.stdout.toString().trim().split(' ').map(Number)
assert.equal(trials,n)
const data={trials,scans:trials*16,missedFrames:missedFirst,missedAll,steps:[6,5,8,7],rotations:[0,90,180,270]}
console.log(data)
fs.writeFileSync(path.join(base,'..','qr-sampling-10.json'),JSON.stringify(data,null,2))
if(missedAll>0)process.exitCode=1
