// Use moderate compression for the single-file portable build.
process.env.ELECTRON_BUILDER_COMPRESSION_LEVEL ??= '4'
module.exports = {
  appId:'StarLatitude.Console',
  productName:'Star Latitude',
  extraMetadata:{
    name:'star-latitude',version:'0.5.1', productName:'Star Latitude', main:'src/release.cjs',
    description:'Flight displays and arrivals for Star Citizen', scripts:undefined,
  },
  // Electron may defer the runtime download until first use after npm ci.
  electronDist:require('node:path').dirname(require('electron')),
  npmRebuild:false,
  directories:{ output:'dist' },
  extraFiles:[{from:'build/generated/StarLatitude.Display.exe',to:'StarLatitude.Display.exe'}],
  extraResources:[...require('../src/deck-desk.cjs').packages.map(name=>({from:'../devices/decks/dist/'+name,to:'decks/'+name})),{from:'build/generated/StarLatitude.Update.exe',to:'StarLatitude.Update.exe'},{from:'build/generated/StarLatitude.Voice.exe',to:'StarLatitude.Voice.exe'},{from:'build/generated/StarLatitude.Lan.exe',to:'StarLatitude.Lan.exe'}],
  files:[
    'src/chrome-watch.cjs','src/deck-bridge.cjs','src/deck-model.js','src/deck-desk.cjs','src/voice-*.cjs',
    'src/replay-*.{cjs,html,js,css}','src/obs-*.{cjs,html,js,css}',
    'src/voices/*.wav','src/boarding-voices.cjs','src/ship-caption*.{cjs,js,html,css}',
    'build/generated/runner.json','src/update-feed.cjs','src/update-manager.cjs','src/update-notes.json','src/update-public.pem',
    'LICENSE','THIRD_PARTY_NOTICES.txt','src/links.json',
    'src/{lan-assistant,rollback-settings,release,release-preload,alert-policy,flight-chimes,alert-clips,latitude,flight-session,gate-arrival,support,report-data,device-profile,title-preview,preferences,title-options,style-options,passphrase,stream,telemetry,titles,quantum-zoom,game-window,replay-key,overlay,overlay-preload,location-context,solar-time,clock-library,reference-sync,contract-reference,companion-update,arrival-group,arrival-journal,mission-cards,site-rules,site-library,site-names}.cjs',
    'src/{overlay.html,overlay.css,overlay.js,layout.js,title-motion.js,title-face.js,title-themes.css,arrival.wav,cinematic-hit-04.wav,cinematic-04-short.wav,cinematic-04-long.wav,cinematic-classic-04-short.wav,cinematic-classic-04-long.wav,tactical-04-short.wav,tactical-04-long.wav,title-grains.js,data/*.json,data/*.svg,data/VERSE-TIME-LICENSE.txt}',
    'src/settings/{app.ico,mark.svg,index.html,style.css,latitude.css,skins.css,signature.css,chrome-theme.css,decks.css,voice.css,references.css,nyx-1.webp,bundle.js,LICENSES.txt}',
    'sdk/{LICENSE,NOTICE,sc/**/*.proto}',
    '!node_modules/koffi/{src/core,src/cnoke,doc,vendor}/**/*',
  ],
  afterPack:async ({appOutDir})=>require('./verify-package.cjs')(appOutDir),
  asarUnpack:['node_modules/@koromix/koffi-win32-x64/**/*'],
  win:{ icon:'src/settings/app.ico', target:['portable','zip'], artifactName:'Star-Latitude-${version}-win-x64.${ext}' },
  // With electron-builder 26.18 this leaves UNPACK_DIR_NAME unset. Each
  // invocation extracts into a fresh NSIS directory before taking the app lock.
  portable:{ requestExecutionLevel:'user', unpackDirName:true },
}
