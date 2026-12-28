'use strict'
const path=require('node:path')
const {syncDemo}=require('../star-big-title-0.3.0/build/demo.cjs')
const args=process.argv.slice(2)
if(args.some(s=>!['--sync','--check'].includes(s)&&!s.startsWith('--root='))||
 args.includes('--sync')&&args.includes('--check'))throw Error('Usage: node tools/sync-demo-060.cjs [--check|--sync] [--root=project]')
const base=path.resolve(args.find(a=>a.startsWith('--root='))?.slice(7)||path.join(__dirname,'..'))
syncDemo(base,args.includes('--sync'))
