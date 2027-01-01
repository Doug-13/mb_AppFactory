'use strict';
const {latest}=require('./consent');
const {mergeSteps}=require('./steps');
/** Divide os dados do Treino Pro em registros pequenos para a conta, e monta de volta. */
function toRecords({mode,ownerName,soloId,students}){
  const out=new Map();
  if(mode)out.set('perfil',{mode,ownerName,soloId});
  // O aluno vem antes dos treinos dele, para outro aparelho nunca receber um treino sem dono.
  for(const s of students){
    const {sessions,measures,activities,steps,...rest}=s;
    out.set('aluno:'+s.id,rest);
    for(const m of measures)out.set('medida:'+s.id+':'+m.id,{...m,aluno:s.id});
    for(const x of sessions)out.set('sessao:'+s.id+':'+x.id,{...x,aluno:s.id});
    for(const a of activities??[])out.set('atividade:'+s.id+':'+a.id,{...a,aluno:s.id});
    // Um registro por mês: um por dia seria muita linha, um só reenviaria anos a cada passo.
    const months={};
    for(const [day,n] of Object.entries(steps??{}))(months[day.slice(0,7)]??={})[day]=n;
    for(const [month,dias] of Object.entries(months))out.set('passos:'+s.id+':'+month,{dias,aluno:s.id});
  }
  return out;
}
function fromRecords(records){
  const byId=new Map(),orphans={};
  for(const [key,v] of records)if(key.startsWith('aluno:'))byId.set(v.id,{...v,sessions:[],measures:[],activities:[],steps:{}});
  for(const [key,v] of records){
    if(key.startsWith('passos:')){const owner=byId.get(v.aluno);if(owner)owner.steps={...owner.steps,...v.dias};else orphans[key]=v;continue;}
    const list=key.startsWith('sessao:')?'sessions':key.startsWith('medida:')?'measures':key.startsWith('atividade:')?'activities':null;
    if(!list){
      // Tipo criado por uma versão mais nova do app: guardar sem usar. Ignorar seria lido como exclusão.
      if(key!=='perfil'&&!key.startsWith('aluno:'))orphans[key]=v;
      continue;
    }
    const {aluno,...item}=v,owner=byId.get(aluno);
    if(owner)owner[list].push(item);else orphans[key]=v;
  }
  for(const s of byId.values()){s.sessions.sort((a,b)=>a.finishedAt-b.finishedAt);s.measures.sort((a,b)=>a.at-b.at);s.activities.sort((a,b)=>a.at-b.at);}
  const p=records.get('perfil')||{};
  return {data:{mode:p.mode||null,ownerName:p.ownerName||'',soloId:p.soloId||null,students:[...byId.values()].sort((a,b)=>a.createdAt-b.createdAt)},orphans};
}
const union=(a,b)=>{const ids=new Set(a.map(x=>x.id));return [...a,...b.filter(x=>!ids.has(x.id))];};
const last=s=>s.sessions.reduce((m,x)=>Math.max(m,x.finishedAt),0);
/** O histórico dos dois é somado. Vale o plano de treino de quem treinou por último. */
function mergeStudent(a,b){
  const workouts=!a.workouts.length||(b.workouts.length&&last(b)>last(a))?b.workouts:a.workouts;
  const notes=!a.notes||a.notes===b.notes?b.notes:b.notes?a.notes+'\n'+b.notes:a.notes;
  const consent=latest(a.consent,b.consent);
  return {...a,...(consent&&{consent}),coachRef:a.coachRef??b.coachRef,name:a.name||b.name,goal:a.goal||b.goal,height:a.height??b.height,notes,workouts,sessions:union(a.sessions,b.sessions),measures:union(a.measures,b.measures),activities:union(a.activities??[],b.activities??[]),steps:mergeSteps(a.steps,b.steps)};
}
/** Junta à conta o que a pessoa já tinha no aparelho. Repetir não duplica nada. */
function combine(base,extra){
  const students=new Map(base.students.map(s=>[s.id,s]));
  const mine=extra.soloId,join=mine&&base.soloId&&mine!==base.soloId&&students.has(base.soloId);
  for(const s of extra.students){
    const id=join&&s.id===mine?base.soloId:s.id,old=students.get(id);
    students.set(id,old?mergeStudent(old,s):s);
  }
  return {data:{mode:base.mode||extra.mode,ownerName:base.ownerName||extra.ownerName,soloId:base.soloId||extra.soloId,students:[...students.values()]},moved:join?{from:mine,to:base.soloId}:null};
}
module.exports={toRecords,fromRecords,combine};
