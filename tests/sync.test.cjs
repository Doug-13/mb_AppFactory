const {test}=require('node:test');
const assert=require('node:assert/strict');
const s=require('../packages/account/sync.js');
const r=require('../packages/training/records.js');
const t=require('../packages/training');
/** Servidor de mentira com as regras do banco: numera cada gravação e apaga o conteúdo do excluído. */
function server(){const rows=new Map();let seq=0;return {rows,remote:{
  pull:async c=>[...rows.values()].filter(x=>x.seq>c).sort((a,b)=>a.seq-b.seq).slice(0,500).map(x=>JSON.parse(JSON.stringify(x))),
  push:async list=>{for(const x of list){rows.delete(x.key);rows.set(x.key,{key:x.key,deleted:x.deleted,data:x.deleted?null:reorder(x.data),seq:++seq});}}}};}
const reorder=v=>Array.isArray(v)?v.map(reorder):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().reverse().map(k=>[k,reorder(v[k])])):v;
function device(srv){let data={mode:null,ownerName:'',soloId:null,students:[]},meta=s.emptyMeta();return {get data(){return data;},set data(d){data=d;},get meta(){return meta;},async sync({failPush=false}={}){
  const rows=await s.pullAll(srv.remote,meta.cursor),local=r.toRecords(data);
  for(const [k,v] of Object.entries(meta.orphans))if(!local.has(k))local.set(k,v);
  const a=s.applyRemote(local,meta,rows),b=r.fromRecords(a.records);data=b.data;meta={...a.meta,orphans:b.orphans};
  const todo=s.pendingRows(r.toRecords(data),meta);if(failPush)throw new Error('rede');
  for(const p of s.batches(todo)){await srv.remote.push(p);meta=s.markPushed(meta,p);}return todo.length;}};}
const session=(id,at)=>({id,workoutId:'w',letter:'A',workoutName:'A',startedAt:at-1,finishedAt:at,entries:[{name:'Supino',group:'Peito',timed:false,sets:[{load:22.5,reps:10}]}]});
const person=(name,sessions=[])=>({...t.emptyStudent(name),workouts:t.templateAB(),sessions});
const solo=st=>({mode:'solo',ownerName:st.name,soloId:st.id,students:[st]});
const ids=st=>st.sessions.map(x=>x.id);

test('conta: aparelho novo recebe tudo, e repetir não envia nada',async()=>{
 const srv=server(),a=device(srv),b=device(srv),me=person('Ana',[session('s1',10),session('s2',20)]);me.measures.push({id:'m1',at:5,values:{weight:70.5}});
 a.data=solo(me);await a.sync();assert.equal(await a.sync(),0);
 assert.equal(await b.sync(),0,'a ordem das chaves do banco não conta como mudança');assert.deepEqual(b.data,a.data);
});
test('conta: treinos feitos sem internet em dois aparelhos são somados',async()=>{
 const srv=server(),a=device(srv),b=device(srv);a.data=solo(person('Ana',[session('s1',10)]));await a.sync();await b.sync();
 a.data.students[0].sessions.push(session('s2',20));b.data.students[0].sessions.push(session('s3',30));
 await a.sync();await b.sync();await a.sync();assert.deepEqual(ids(a.data.students[0]),['s1','s2','s3']);assert.deepEqual(a.data,b.data);
});
test('conta: exclusão chega ao outro aparelho e não volta',async()=>{
 const srv=server(),a=device(srv),b=device(srv);a.data=solo(person('Ana',[session('s1',10),session('s2',20)]));await a.sync();await b.sync();
 a.data.students[0].sessions.shift();await a.sync();await b.sync();await a.sync();
 assert.deepEqual(ids(b.data.students[0]),['s2']);assert.deepEqual(ids(a.data.students[0]),['s2']);
 assert.equal([...srv.rows.values()].find(x=>x.key.endsWith(':s1')).data,null,'conteúdo apagado no servidor');
});
test('conta: aluno excluído some com os treinos; edição feita em outro aparelho o mantém',async()=>{
 const srv=server(),a=device(srv),b=device(srv),x=person('X',[session('s1',1)]),y=person('Y');a.data={mode:'coach',ownerName:'Prof',soloId:null,students:[x,y]};await a.sync();await b.sync();
 a.data.students=[y];await a.sync();await b.sync();assert.deepEqual(b.data.students.map(q=>q.name),['Y']);assert.deepEqual(b.meta.orphans,{});
 a.data.students=[];b.data.students[0].goal='Força';await b.sync();await a.sync();assert.equal(a.data.students[0].goal,'Força');
});
test('conta: envio que falha é repetido inteiro depois',async()=>{
 const srv=server(),a=device(srv);a.data=solo(person('Ana',[session('s1',10)]));await assert.rejects(a.sync({failPush:true}));assert.equal(srv.rows.size,0);await a.sync();assert.equal(srv.rows.size,3);
});
test('conta: treino que chega antes do aluno espera, sem ser apagado na conta',async()=>{
 const srv=server(),b=device(srv),me=person('Ana',[session('s1',10)]),rows=[...r.toRecords(solo(me))].map(([key,data])=>({key,data,deleted:false}));
 await srv.remote.push(rows.filter(x=>x.key.startsWith('sessao')));assert.equal(await b.sync(),0);assert.equal(b.data.students.length,0);
 await srv.remote.push(rows.filter(x=>!x.key.startsWith('sessao')));assert.equal(await b.sync(),0);assert.deepEqual(ids(b.data.students[0]),['s1']);
});
test('conta: mais registros que uma página',async()=>{
 const srv=server(),a=device(srv),b=device(srv);a.data=solo(person('Ana',Array.from({length:1203},(_,i)=>session('s'+i,i+1))));await a.sync();await b.sync();assert.equal(b.data.students[0].sessions.length,1203);
});
test('conta: quem usava sem conta leva os dados, e repetir não duplica',()=>{
 const old=person('Ana',[session('s1',10)]),phone={...person('Ana',[session('s2',50)]),goal:'Força'};
 assert.deepEqual(r.combine(r.fromRecords(new Map()).data,solo(phone)).data,solo(phone),'conta vazia');
 const one=r.combine(solo(old),solo(phone));assert.deepEqual(one.moved,{from:phone.id,to:old.id});
 assert.equal(one.data.students.length,1);assert.deepEqual(ids(one.data.students[0]),['s1','s2']);assert.equal(one.data.students[0].goal,'Força');
 assert.deepEqual(one.data.students[0].workouts,phone.workouts,'vale o plano de quem treinou por último');
 assert.deepEqual(r.combine(one.data,solo(phone)).data,one.data);
 const coach={mode:'coach',ownerName:'Prof',soloId:null,students:[person('X')]};assert.equal(r.combine(solo(old),coach).data.students.length,2);
});
const activity=(id,at)=>({id,kind:'corrida',at,seconds:1800,km:5,level:1,note:''});
test('atividade é um registro próprio e chega ao outro aparelho',async()=>{const srv=server(),a=device(srv),b=device(srv);const st=person('Ana');st.activities=[activity('x',10)];a.data=solo(st);await a.sync();assert.ok(srv.rows.has('atividade:'+st.id+':x'));assert.equal(srv.rows.get('aluno:'+st.id).data.activities,undefined);await b.sync();assert.equal(b.data.students[0].activities[0].km,5);
  a.data={...a.data,students:[{...a.data.students[0],activities:[...a.data.students[0].activities,activity('y',20)]}]};b.data={...b.data,students:[{...b.data.students[0],activities:[activity('z',30)]}]};await a.sync();await b.sync();await a.sync();for(const d of [a,b])assert.deepEqual(d.data.students[0].activities.map(x=>x.id),['y','z']);});
test('aluno antigo, sem atividades, não gera envio ao atualizar o app',async()=>{const srv=server(),a=device(srv);const st=person('Ana');delete st.activities;a.data=solo(st);await a.sync();a.data=solo({...st,activities:[]});assert.equal(await a.sync(),0);});
test('juntar contas soma as atividades',()=>{const x=person('Ana'),y=person('Ana');x.activities=[activity('1',1)];delete y.activities;assert.equal(r.combine(solo(x),solo(y)).data.students[0].activities.length,1);y.activities=[activity('2',2)];assert.deepEqual(r.combine(solo(x),solo(y)).data.students[0].activities.map(a=>a.id),['1','2']);});
test('registro de versão mais nova é guardado e nunca apagado',async()=>{const srv=server(),a=device(srv);a.data=solo(person('Ana'));await a.sync();await srv.remote.push([{key:'futuro:x',deleted:false,data:{v:1}}]);for(let i=0;i<2;i++){assert.equal(await a.sync(),0);assert.deepEqual(srv.rows.get('futuro:x').data,{v:1});assert.equal(srv.rows.get('futuro:x').deleted,false);}});
test('passos: um registro por mês, que chega ao outro aparelho e pode ser apagado',async()=>{const srv=server(),a=device(srv),b=device(srv);const st=person('Ana');st.steps={'2026-11-30':10,'2026-12-01':20,'2026-12-02':30};a.data=solo(st);await a.sync();assert.deepEqual([...srv.rows.keys()].filter(k=>k.startsWith('passos:')).sort(),['passos:'+st.id+':2026-11','passos:'+st.id+':2026-12']);assert.equal(srv.rows.get('aluno:'+st.id).data.steps,undefined);await b.sync();assert.deepEqual(b.data.students[0].steps,st.steps);assert.equal(await b.sync(),0);
  a.data=solo({...a.data.students[0],steps:{...st.steps,'2026-12-02':99}});assert.equal(await a.sync(),1);await b.sync();assert.equal(b.data.students[0].steps['2026-12-02'],99);a.data=solo({...a.data.students[0],steps:{}});await a.sync();await b.sync();assert.deepEqual(b.data.students[0].steps,{});});
test('juntar contas fica com o maior total de cada dia; sem passos não gera envio',async()=>{const x=person('Ana'),y=person('Ana');x.steps={'2026-12-01':5,'2026-12-02':9};y.steps={'2026-12-01':8};assert.deepEqual(r.combine(solo(x),solo(y)).data.students[0].steps,{'2026-12-01':8,'2026-12-02':9});const srv=server(),d=device(srv),st=person('Bia');d.data=solo(st);await d.sync();d.data=solo({...st,steps:{}});assert.equal(await d.sync(),0);});
