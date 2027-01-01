const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {emptyStudent,encodePlan,decodeCode,applyPlan,templateAB}=require('../packages/training');
const C=require('../packages/training/consent');
const {toRecords,fromRecords,combine}=require('../packages/training/records');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const links=JSON.parse(read('apps/treino-pro/privacy.json')),app=JSON.parse(read('apps/treino-pro/app.json')).expo;
const medida={id:'m1',at:5,values:{weight:80}};
const conta=(...students)=>({mode:'solo',ownerName:'Ana',soloId:students[0].id,students});

test('medidas só depois da autorização, e retirar apaga as medidas',()=>{
  const novo=emptyStudent('Ana',1);assert.equal(C.hasConsent(novo),false);assert.equal(C.hasConsent(null),false);
  const sim={...C.authorize(novo,'self',9),measures:[medida],sessions:[{id:'s'}]};
  assert.equal(C.hasConsent(sim),true);assert.deepEqual(sim.consent,{at:9,by:'self',v:C.VERSION});
  const nao=C.withdraw(sim);assert.equal(C.hasConsent(nao),false);assert.deepEqual(nao.measures,[]);assert.equal(nao.sessions.length,1);assert.ok(!('consent' in nao));
});
test('uma autorização de texto antigo não vale para o novo',()=>{
  assert.equal(C.hasConsent({...emptyStudent('Ana'),consent:{at:1,by:'self',v:C.VERSION-1}}),false);
});
test('código recebido sem autorização entra sem as medidas',()=>{
  const plano=decodeCode(encodePlan({...emptyStudent('Ana'),workouts:templateAB(),measures:[medida]}));
  assert.equal(plano.measures.length,1);
  const s=applyPlan(emptyStudent('Ana'),C.withoutMeasures(plano));assert.deepEqual(s.measures,[]);assert.equal(s.workouts.length,2);
});
test('a autorização vai para a conta, volta dela e sobrevive à junção',()=>{
  const sim=C.authorize(emptyStudent('Ana',1),'self',9),volta=fromRecords(toRecords(conta(sim))).data.students[0];
  assert.deepEqual(volta.consent,sim.consent);
  const sem={...sim};delete sem.consent;
  assert.deepEqual(combine(conta(sem),conta(sim)).data.students[0].consent,sim.consent);
  assert.equal(combine(conta(C.authorize(sim,'self',20)),conta(sim)).data.students[0].consent.at,20);
  assert.ok(!('consent' in combine(conta(sem),conta(sem)).data.students[0]));
});
test('o endereço da política é o mesmo no app, no Health Connect e no site',()=>{
  const plugin=app.plugins.find(p=>p[0]==='@appfactory/steps/plugin');
  assert.equal(plugin[1].policy,links.policy);assert.ok(!app.plugins.includes('react-native-health-connect'));
  for(const url of [links.policy,links.deletion])assert.ok(fs.existsSync(path.join(root,'site',url.split('/mb_AppFactory/')[1])),url);
});
test('as páginas trazem contato, prazo e idade, sem trecho por preencher',()=>{
  const pol=read('site/trainingup/privacidade.html'),del=read('site/trainingup/excluir-conta.html');
  for(const html of [pol,del]){assert.ok(html.includes('mailto:'+links.email));assert.ok(html.includes(`até ${links.answerDays} dias`));assert.doesNotMatch(html,/\[[^\]]*\]/);}
  assert.ok(pol.includes(links.minAge+' anos'));assert.ok(pol.includes('href="excluir-conta.html"'));assert.ok(del.includes('href="privacidade.html"'));
  assert.ok(del.includes('Apagar medidas e retirar autorização')&&read('apps/treino-pro/src/screens/Measures.tsx').includes('Apagar medidas e retirar autorização'));
  assert.ok(del.includes('Apagar passos guardados')&&read('apps/treino-pro/src/screens/Steps.tsx').includes('Apagar passos guardados'));
});
test('plugin do Health Connect abre a política no lugar do app e não duplica ao repetir',()=>{
  const {addToManifest}=require('../packages/steps/plugin.js');
  const m={manifest:{application:[{$:{'android:name':'.MainApplication'},activity:[{$:{'android:name':'.MainActivity'}}]}]}};
  addToManifest(addToManifest(m));const a=m.manifest.application[0],nome='com.appfactory.steps.PrivacyPolicyActivity';
  assert.deepEqual(a.activity.map(x=>x.$['android:name']),['.MainActivity',nome]);
  assert.equal(a['activity-alias'].length,1);assert.equal(a['activity-alias'][0].$['android:targetActivity'],nome);
  assert.throws(()=>require('../packages/steps/plugin.js')({},{}),/política/);
});
