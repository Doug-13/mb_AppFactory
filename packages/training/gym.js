'use strict';
const {METRICS}=require('./index');
/** Regras do vínculo com academias que não dependem de tela nem de rede. */
const CODE='[A-HJ-NP-Z2-9]{4}';
/** Aceita o código com ou sem traço, ou a mensagem inteira do convite. */
function normalizeGymCode(text){
  const raw=String(text??''),found=new RegExp(`(?:^|[^A-Za-z0-9])(${CODE})-(${CODE})(?![A-Za-z0-9])`,'i').exec(raw);
  return (found?found[1]+found[2]:raw.replace(/[^A-Za-z0-9]/g,'').slice(0,8)).toUpperCase();
}
const isGymCode=text=>new RegExp(`^${CODE}${CODE}$`).test(normalizeGymCode(text));
const showGymCode=code=>code.slice(0,4)+'-'+code.slice(4);
const inviteText=(name,code)=>`Vincule seu Treino Pro à academia ${name}.\n\nNo app, abra Ajustes, Academia, Entrar com código, e use este código:\n\n${showGymCode(code)}\n\nVocê escolhe o que compartilhar e pode sair quando quiser.`;

const MESSAGES={
  gym_code:'Não encontrei uma academia com este código. Confira com ela, porque o código pode ter mudado.',
  gym_already:'Você já está nesta academia.',
  gym_limit:'Você chegou ao limite de 5 academias cadastradas.',
  gym_denied:'Você não tem mais acesso a esta academia ou a este aluno.',
};
function gymErrorText(error){
  const text=String(error?.message??'');
  if(MESSAGES[text])return MESSAGES[text];
  if(error?.name==='AbortError'||/abort|network request failed|failed to fetch|fetch failed/i.test(text))return 'Sem conexão. Confira a internet e tente de novo.';
  return 'Não foi possível concluir. Tente de novo.';
}

const TIME=8640000000000000;
const isObject=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const text=(v,max)=>typeof v==='string'?v.slice(0,max):'';
const amount=(v,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=max;
const array=(v,max)=>Array.isArray(v)?v.slice(0,max):[];
function cleanSession(x){
  if(!isObject(x)||!Array.isArray(x.entries)||!text(x.id,40)||!/^[A-Z]$/.test(x.letter)||!amount(x.startedAt,TIME)||!amount(x.finishedAt,TIME))return [];
  const entries=array(x.entries,60).filter(e=>isObject(e)&&text(e.name,80)).map(e=>({name:text(e.name,80),group:text(e.group,40),timed:e.timed===true,
    sets:array(e.sets,20).filter(s=>isObject(s)&&amount(s.load,9999)&&amount(s.reps,36000)).map(s=>({load:s.load,reps:s.reps,...(amount(s.km,500)&&s.km?{km:s.km}:{})}))}));
  return [{id:text(x.id,40),workoutId:'',letter:x.letter,workoutName:text(x.workoutName,80),startedAt:x.startedAt,finishedAt:x.finishedAt,entries}];
}
function cleanMeasure(m){
  if(!isObject(m)||!text(m.id,40)||!amount(m.at,TIME))return [];
  const values={};
  for(const {key} of METRICS)if(isObject(m.values)&&amount(m.values[key],999))values[key]=m.values[key];
  return [{id:text(m.id,40),at:m.at,values}];
}
/** O conteúdo foi gravado pelo aparelho do aluno. O que vier fora do formato é descartado, para não derrubar a tela do professor. */
const cleanShared=d=>({user:d.user,name:text(d.name,80),sessions:d.sessions?d.sessions.flatMap(cleanSession):null,measures:d.measures?d.measures.flatMap(cleanMeasure):null});
module.exports={normalizeGymCode,isGymCode,showGymCode,inviteText,gymErrorText,cleanShared};
