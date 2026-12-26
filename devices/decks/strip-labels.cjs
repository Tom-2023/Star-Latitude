'use strict';
// Development and the settings preview share the app's short names. The offline
// bundle replaces this module with just the resolved, immutable label data.
const {labels}=require('../../star-big-title-0.3.0/src/deck-model.js')
module.exports=Object.freeze(Object.fromEntries(Object.entries(labels).map(([id,x])=>[id,[x.zh,x.en]])))
