const {test}=require('node:test');
const assert=require('node:assert/strict');
const dir='../apps/treino-pro/';
const config=require(dir+'app.json').expo,units=require(dir+'ads.json'),eas=require(dir+'eas.json').build;
test('anúncios: app e blocos são da mesma conta do AdMob',()=>{
 const plugin=config.plugins.find(p=>p[0]==='react-native-google-mobile-ads');
 const m=/^(ca-app-pub-\d{16})~\d{10}$/.exec(plugin[1].androidAppId);
 assert.ok(m);
 for(const k of ['native','banner'])assert.match(units[k],new RegExp('^'+m[1]+'/\\d{10}$'));
 assert.notEqual(units.native,units.banner);
});
test('anúncios: blocos reais só no build da loja',()=>{
 assert.equal(eas.production.env.EXPO_PUBLIC_ADS,'real');
 assert.equal(eas.preview.env?.EXPO_PUBLIC_ADS,undefined);
});
