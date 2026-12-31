const {test}=require('node:test');
const assert=require('node:assert/strict');
const a=require('../packages/account/logic.js');
const memory=(limit=2048)=>{const map=new Map();return {map,getItem:async k=>map.has(k)?map.get(k):null,setItem:async(k,v)=>{assert.match(k,/^[\w.-]+$/);assert.ok(Buffer.byteLength(v)<=limit);assert.equal(Buffer.from(v).toString(),v,'emoji partido ao meio');map.set(k,v);},removeItem:async k=>{map.delete(k);}};};

test('conta: e-mail e código são limpos e conferidos',()=>{
 assert.equal(a.normalizeEmail('  Ana@Exemplo.COM '),'ana@exemplo.com');
 assert.ok(a.isEmail('ana@exemplo.com.br'));
 for(const bad of ['','ana','ana@','ana@exemplo','a b@c.com'])assert.ok(!a.isEmail(bad),bad);
 assert.equal(a.normalizeCode(' 123 456 '),'123456');
 assert.ok(a.isCode('123456')&&a.isCode('12345678')&&!a.isCode('12345'));
});
test('conta: volta do navegador com código, desistência e erro',()=>{
 const to=a.redirectUrl('appfactory-treino-pro');
 assert.equal(to,'appfactory-treino-pro://conta');
 assert.deepEqual(a.readRedirect(to+'?code=abc-1'),{code:'abc-1',cancelled:false,error:null});
 assert.equal(a.readRedirect(to+'?error=access_denied').cancelled,true);
 assert.equal(a.readRedirect(to+'#error=server_error&error_description=Falha+geral').error,'Falha geral');
 assert.equal(a.readRedirect(to).code,null);
});
test('conta: sessão grande passa pelo cofre em partes e volta inteira',async()=>{
 const m=memory(),s=a.chunkedStore(m),big=JSON.stringify({name:'Á😀'.repeat(900),token:'x'.repeat(3001)});
 await s.setItem('conta',big);assert.equal(await s.getItem('conta'),big);
 await s.setItem('conta','curta');assert.equal(await s.getItem('conta'),'curta');
 assert.equal(m.map.size,2,'partes antigas apagadas');
 await s.removeItem('conta');assert.equal(m.map.size,0);assert.equal(await s.getItem('conta'),null);
});
test('conta: gravação interrompida mantém a sessão anterior; parte perdida pede login',async()=>{
 const m=memory(),s=a.chunkedStore(m);
 await s.setItem('conta','antiga'.repeat(300));
 const set=m.setItem;m.setItem=async(k,v)=>{if(k==='conta')throw new Error('fechou');return set(k,v);};
 await assert.rejects(s.setItem('conta','nova'.repeat(300)));
 assert.equal(await s.getItem('conta'),'antiga'.repeat(300));
 m.map.delete('conta.a.1');assert.equal(await s.getItem('conta'),null);
});
test('conta: sem internet a pessoa continua conectada pela sessão guardada',()=>{
 const raw=JSON.stringify({refresh_token:'r',user:{id:'1',email:'a@b.com',user_metadata:{full_name:'Ana'}}});
 assert.deepEqual(a.storedUser(raw),{id:'1',email:'a@b.com',name:'Ana'});
 assert.equal(a.storedUser(null),null);assert.equal(a.storedUser('{'),null);assert.equal(a.storedUser('{"user":{"id":"1"}}'),null);
});
test('conta: erros viram mensagens em português',()=>{
 assert.match(a.accountErrorText({code:'otp_expired'}),/código/);
 assert.match(a.accountErrorText({name:'AuthRetryableFetchError',message:'x'}),/internet/);
 assert.match(a.accountErrorText({message:'TypeError: Network request failed'}),/internet/);
 assert.match(a.accountErrorText(new Error('internal detail')),/^Não foi possível/);
});
test('conta: nenhuma chave secreta do Supabase no repositório',()=>{
 const text=require('node:fs').readFileSync(require('node:path').join(__dirname,'../packages/account/config.ts'),'utf8');
 const key=/^\s*key:'([^']*)'/m.exec(text)[1];
 assert.ok(!key.startsWith('sb_secret_'));
 if(key.startsWith('eyJ'))assert.equal(JSON.parse(Buffer.from(key.split('.')[1],'base64url')).role,'anon');
});
