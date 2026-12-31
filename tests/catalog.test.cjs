const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const catalog=require('../scripts/catalog.json');
const root=path.resolve(__dirname,'..');
test('catálogo de onze apps independentes',()=>{
 assert.equal(catalog.length,11);
 assert.equal(new Set(catalog.map(a=>a.slug)).size,11);
 const ids=new Set();
 for(const app of catalog){
  const dir=path.join(root,'apps',app.slug);
  const config=require(path.join(dir,'app.json')).expo;
  const pkg=require(path.join(dir,'package.json'));
  assert.equal(config.slug,app.slug);
  assert.equal(pkg.name,'@appfactory/'+app.slug);
  assert.ok(!ids.has(config.android.package));
  ids.add(config.android.package);
  assert.equal(config.ios.bundleIdentifier,config.android.package);
  for(const file of ['App.tsx','index.js','tsconfig.json','eas.json','metro.config.js'])assert.ok(fs.existsSync(path.join(dir,file)),app.slug+'/'+file);
 }
 assert.equal(catalog.filter(a=>a.status==='mvp').length,2);
});
test('gerador idempotente não sobrescreve arquivos',()=>{
 const files=catalog.flatMap(a=>['App.tsx','app.json','package.json'].map(f=>path.join(root,'apps',a.slug,f)));
 const contents=files.map(f=>fs.readFileSync(f));
 require('node:child_process').execFileSync(process.execPath,[path.join(root,'scripts','scaffold.cjs')]);
 files.forEach((f,i)=>assert.deepEqual(fs.readFileSync(f),contents[i]));
});
