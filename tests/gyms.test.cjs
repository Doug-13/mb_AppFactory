const {test,before}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {PGlite}=require('@electric-sql/pglite');
const G=require('../packages/training/gym');

// Roda as migrações de verdade em um Postgres local, com o mínimo do Supabase em volta.
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const DONO=id(1),PROF=id(2),ALUNO=id(3),OUTRO=id(4),DONO2=id(5);
let db;
async function as(user,sql,args=[],role='authenticated'){
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user??'']);
  await db.exec('set role '+role);
  try{return (await db.query(sql,args)).rows;}finally{await db.exec('reset role');}
}
const call=async(user,fn,...args)=>(await as(user,`select public.${fn}(${args.map((_,i)=>'$'+(i+1)).join(',')}) as r`,args))[0].r;
const fails=(job,code)=>assert.rejects(job,e=>{assert.match(e.message,code);return true;});
const put=(user,key,data)=>as(user,"insert into public.app_records(app,key,data) values('treino-pro',$1,$2) on conflict(user_id,app,key) do update set data=excluded.data",[key,data]);
const sessao=(n,at=Date.now())=>({id:n,workoutId:'w',letter:'A',workoutName:'Peito',startedAt:at-1000,finishedAt:at,entries:[],aluno:'eu'});
const codeOf=async(user,gym)=>(await call(user,'gym_panel',gym)).code;

before(async()=>{
  db=new PGlite();
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth,public to anon,authenticated;
    alter default privileges in schema public grant all on tables to anon,authenticated;
    alter default privileges in schema public grant execute on functions to anon,authenticated;`);
  const dir=path.join(__dirname,'../supabase/migrations');
  for(const f of fs.readdirSync(dir).sort())await db.exec(fs.readFileSync(path.join(dir,f),'utf8'));
  for(const u of [DONO,PROF,ALUNO,OUTRO,DONO2])await db.query('insert into auth.users values($1)',[u]);
  await put(ALUNO,'perfil',{mode:'coach',ownerName:'Ana',soloId:'eu'});
  await put(ALUNO,'aluno:eu',{id:'eu',name:'Ana',notes:'segredo'});
  await put(ALUNO,'sessao:eu:s1',{...sessao('s1'),extra:'segredo'});
  await put(ALUNO,'medida:eu:m1',{id:'m1',at:Date.now(),values:{weight:70},aluno:'eu'});
  // Aluno que a própria Ana atende como professora: nunca pode aparecer para a academia.
  await put(ALUNO,'sessao:eu2:s9',{...sessao('s9'),aluno:'eu2'});
  await put(ALUNO,'medida:eu2:m9',{id:'m9',at:1,values:{weight:99},aluno:'eu2'});
});

test('sem conta e sem função não há acesso',async()=>{
  for(const t of ['gyms','gym_staff','gym_students'])for(const role of ['anon','authenticated'])await fails(as(DONO,'select * from public.'+t,[],role),/permission denied/);
  await fails(as(null,'select public.my_gyms()',[],'anon'),/permission denied/);
  await fails(call(null,'my_gyms'),/not authenticated/);
  // As funções internas aceitam qualquer pessoa como parâmetro, então não podem ser chamadas pelo app.
  await fails(as(DONO,"select * from public.gym_records($1,'sessao')",[ALUNO]),/permission denied/);
  await fails(as(DONO,'select public.gym_role($1,$2)',[id(9),ALUNO]),/permission denied/);
});

test('vínculo, autorização, isolamento e saída',async()=>{
  const gym=await call(DONO,'gym_create',' Academia Força ','Santos','Dora'),other=await call(DONO2,'gym_create','Rival','','Rui');
  const code=await codeOf(DONO,gym);
  assert.match(code,/^[A-HJ-NP-Z2-9]{8}$/);
  assert.deepEqual(await call(ALUNO,'gym_preview',code.toLowerCase().slice(0,4)+'-'+code.slice(4)),{id:gym,name:'Academia Força',city:'Santos'});
  await fails(call(ALUNO,'gym_preview','AAAAAAAA'),/gym_code/);

  await call(ALUNO,'gym_join',code,'Ana',false,false);
  await fails(call(ALUNO,'gym_join',code,'Ana',true,true),/gym_already/);
  let seen=await call(DONO,'gym_student',gym,ALUNO);
  assert.equal(seen.sessions,null);assert.equal(seen.measures,null);
  let row=(await call(DONO,'gym_panel',gym)).students[0];
  assert.deepEqual([row.name,row.last,row.month],['Ana',null,0]);

  await call(ALUNO,'gym_share',gym,true,false);
  seen=await call(DONO,'gym_student',gym,ALUNO);
  assert.deepEqual(seen.sessions.map(s=>s.id),['s1']);assert.equal(seen.measures,null);
  await call(ALUNO,'gym_share',gym,true,true);
  seen=await call(DONO,'gym_student',gym,ALUNO);
  assert.deepEqual(seen.measures.map(m=>m.id),['m1']);
  assert.doesNotMatch(JSON.stringify(seen),/segredo/);
  row=(await call(DONO,'gym_panel',gym)).students[0];assert.equal(row.month,1);assert.ok(row.last>0);

  // Outra academia não vê nada, nem usando o próprio id de academia com o aluno alheio.
  for(const g of [gym,other])await fails(call(DONO2,'gym_student',g,ALUNO),/gym_denied/);
  for(const fn of ['gym_panel','gym_delete','gym_new_code'])await fails(call(DONO2,fn,gym),/gym_denied/);
  await fails(call(DONO2,'gym_remove_student',gym,ALUNO),/gym_denied/);
  await fails(call(OUTRO,'gym_share',gym,true,true),/gym_denied/);
  await fails(call(ALUNO,'gym_panel',gym),/gym_denied/);
  assert.deepEqual((await call(OUTRO,'my_gyms')),{training:[],working:[]});

  // Professor só entra depois da aprovação do dono, e não pode aprovar a si mesmo.
  await call(PROF,'gym_join_staff',code,'Paulo');
  for(const job of [()=>call(PROF,'gym_panel',gym),()=>call(PROF,'gym_student',gym,ALUNO),()=>call(PROF,'gym_approve_staff',gym,PROF)])await fails(job(),/gym_denied/);
  assert.deepEqual((await call(PROF,'my_gyms')).working[0],{id:gym,name:'Academia Força',city:'Santos',role:'pending',requests:0});
  assert.equal((await call(DONO,'my_gyms')).working[0].requests,1);
  assert.deepEqual((await call(ALUNO,'my_gyms')).training[0].team,['Dora']);
  await call(DONO,'gym_approve_staff',gym,PROF);
  assert.deepEqual((await call(ALUNO,'my_gyms')).training[0].team,['Dora','Paulo']);
  assert.equal((await call(PROF,'gym_student',gym,ALUNO)).sessions.length,1);
  for(const fn of ['gym_delete','gym_new_code'])await fails(call(PROF,fn,gym),/gym_denied/);
  await fails(call(PROF,'gym_update',gym,'x',''),/gym_denied/);
  await call(DONO,'gym_remove_staff',gym,PROF);
  await fails(call(PROF,'gym_student',gym,ALUNO),/gym_denied/);

  // Retirar a autorização corta na hora; sair também.
  await call(ALUNO,'gym_share',gym,false,true);
  assert.equal((await call(DONO,'gym_student',gym,ALUNO)).sessions,null);
  await call(ALUNO,'gym_remove_student',gym,ALUNO);
  await fails(call(DONO,'gym_student',gym,ALUNO),/gym_denied/);
  assert.equal((await as(ALUNO,'select * from public.app_records')).length,6);

  await call(DONO,'gym_new_code',gym);
  await fails(call(ALUNO,'gym_join',code,'Ana',false,false),/gym_code/);
});

test('excluir contas não quebra nem deixa sobras',async()=>{
  const gym=await call(DONO,'gym_create','Outra','','Dora'),code=await codeOf(DONO,gym);
  await call(ALUNO,'gym_join',code,'Ana',true,true);await call(OUTRO,'gym_join',code,'Téo',true,true);
  // Conta sem histórico salvo: vazio, sem erro.
  assert.deepEqual((await call(DONO,'gym_student',gym,OUTRO)).sessions,[]);
  // Histórico malformado de um aluno não pode derrubar o painel da academia.
  await put(ALUNO,'sessao:eu:ruim',{finishedAt:'ontem'});
  assert.equal((await call(DONO,'gym_panel',gym)).students.length,2);
  assert.equal((await call(DONO,'gym_student',gym,ALUNO)).sessions.length,1);
  await call(OUTRO,'delete_my_account');
  assert.deepEqual((await call(DONO,'gym_panel',gym)).students.map(s=>s.name),['Ana']);
  await call(DONO,'delete_my_account');
  assert.deepEqual(await call(ALUNO,'my_gyms'),{training:[],working:[]});
  assert.equal((await as(ALUNO,'select * from public.app_records')).length,7);
});

test('cada dono cadastra até 5 academias',async()=>{
  for(let i=0;i<4;i++)await call(DONO2,'gym_create','A'+i,'','Rui');
  await fails(call(DONO2,'gym_create','A5','','Rui'),/gym_limit/);
});

test('código, convite e erros no app',()=>{
  assert.equal(G.normalizeGymCode('abcd-efgh'),'ABCDEFGH');
  assert.equal(G.showGymCode('ABCDEFGH'),'ABCD-EFGH');
  assert.equal(G.isGymCode('abcd efg'),false);
  assert.equal(G.normalizeGymCode(G.inviteText('Força','ABCDEFGH')),'ABCDEFGH');
  assert.match(G.gymErrorText({message:'gym_code'}),/código/);
  assert.match(G.gymErrorText({message:'TypeError: Network request failed'}),/internet/);
});
test('dados estranhos vindos de um aluno são descartados',()=>{
  const ok=sessao('s1');ok.entries=[{name:'Supino',group:'Peito',timed:false,sets:[{load:20,reps:10}]}];
  const got=G.cleanShared({user:'u',name:'Ana',since:'2026-12-31',sessions:[ok,null,{},{...ok,entries:'x'},{...ok,id:'s2',entries:[null,{name:1}]}],measures:[{id:'m',at:1,values:{weight:70,fat:'x'}},{id:'n',at:'x'}]});
  assert.deepEqual(got.sessions.map(s=>[s.id,s.entries.length]),[['s1',1],['s2',0]]);
  assert.deepEqual(got.measures,[{id:'m',at:1,values:{weight:70}}]);
  assert.equal(G.cleanShared({user:'u',name:'Ana',sessions:null,measures:null}).sessions,null);
});
