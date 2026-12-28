'use strict';
// Development and the settings preview share the app's short names. The offline
// bundle replaces this module with just the resolved, immutable label data.
const {labels}=require('../../star-big-title-0.3.0/src/deck-model.js')
const dictionary=require('../../star-big-title-0.3.0/src/data/locations.json')
const $places=Object.fromEntries(Object.entries(dictionary).map(([id,x])=>[id,[x.zh||x.en,x.en||x.zh]]))
module.exports=Object.freeze({...Object.fromEntries(Object.entries(labels).map(([id,x])=>[id,[x.zh,x.en]])),$places})
