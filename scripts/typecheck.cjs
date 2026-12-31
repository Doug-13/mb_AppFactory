const {spawnSync}=require('node:child_process');
const path=require('node:path');
const apps=require('./catalog.json');
const tsc=require.resolve('typescript/bin/tsc');
for(const a of apps){
 console.log('TypeScript:',a.slug);
 const r=spawnSync(process.execPath,[tsc,'--noEmit','-p',path.join(__dirname,'..','apps',a.slug,'tsconfig.json')],{stdio:'inherit'});
 if(r.status!==0)process.exit(r.status||1);
}
