// Use moderate compression for the single-file portable build.
process.env.ELECTRON_BUILDER_COMPRESSION_LEVEL ??= '4'
module.exports = {
  appId:'StarLatitude.Console',
  productName:'Star Latitude',
  extraMetadata:{
    name:'star-latitude',version:'0.6.0', productName:'Star Latitude', main:'src/release.cjs',
    description:'Flight displays and arrivals for Star Citizen', scripts:undefined,
  },
  // Electron may defer the runtime download until first use after npm ci.
  electronDist:require('node:path').dirname(require('electron')),
  npmRebuild:false,
  directories:{ output:'dist' },
  extraFiles:[{from:'build/generated/StarLatitude.Display.exe',to:'StarLatitude.Display.exe'}],
  extraResources:[{from:'../tools/wake-060/Get-WakeModel.ps1',to:'Get-WakeModel.ps1'},...require('../src/deck-desk.cjs').packages.map(name=>({from:'../devices/decks/dist/'+name,to:'decks/'+name})),{from:'build/generated/StarLatitude.Update.exe',to:'StarLatitude.Update.exe'},{from:'build/generated/StarLatitude.Voice.exe',to:'StarLatitude.Voice.exe'},{from:'build/generated/StarLatitude.Lan.exe',to:'StarLatitude.Lan.exe'}],
  files:[
    'src/arrival-watch.cjs','src/arrival-keys.json','src/ship-radio*.cjs','src/settings/ship-radio.css','src/settings/first-tour.css',
    'src/quantum-music.cjs','src/chrome-watch.cjs','src/deck-bridge.cjs','src/deck-model.js','src/deck-desk.cjs','src/deck-check.cjs','src/deck-profile.cjs','src/voice-*.cjs','src/flight-report*.cjs','src/flight-report-tanks.json',
    'src/replay-*.{cjs,html,js,css}','src/obs-*.{cjs,html,js,css}',
    'src/fighter-zh.json','src/fighter-zh-pcm.json','src/voices/*.wav','src/voices/fleet/*.slv','src/crew-{events,lines,play}.cjs','src/boarding-voices.cjs','src/ship-caption*.{cjs,js,html,css}',
    'build/generated/runner.json','src/update-transfer.cjs','src/update-integrity.cjs','src/settings/update-controls.css','src/update-feed.cjs','src/update-manager.cjs','src/update-notes.json','src/update-public.pem',
    'LICENSE','THIRD_PARTY_NOTICES.txt','src/links.json',
    'src/{lan-assistant,rollback-settings,release,release-preload,alert-policy,alert-rules,flight-chimes,alert-clips,latitude,flight-session,gate-arrival,support,report-data,device-profile,title-preview,preferences,title-options,style-options,passphrase,stream,telemetry,titles,quantum-zoom,game-window,replay-key,overlay,overlay-preload,location-context,solar-time,clock-library,reference-sync,contract-reference,companion-update,arrival-group,arrival-journal,mission-cards,site-rules,site-library,site-names}.cjs',
    'src/{overlay.html,overlay.css,overlay.js,layout.js,title-motion.js,title-face.js,title-themes.css,arrival.wav,cinematic-hit-04.wav,cinematic-04-short.wav,cinematic-04-long.wav,cinematic-classic-04-short.wav,cinematic-classic-04-long.wav,tactical-04-short.wav,tactical-04-long.wav,title-grains.js,data/*.json,data/*.svg,data/VERSE-TIME-LICENSE.txt}',
    'src/settings/{app.ico,mark.svg,index.html,style.css,latitude.css,skins.css,signature.css,chrome-theme.css,decks.css,voice.css,assistant.css,flight-reports.css,haul.css,mist-glass.css,controls.css,health.css,glass-unified.css,apple-guide.css,ios-steps.webm,backers-wechat.jpg,backers-alipay.jpg,references.css,nyx-1.webp,bundle.js,LICENSES.txt}',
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
