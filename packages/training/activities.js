'use strict';
const {stepsSummary}=require('./steps');
/**
 * Atividades fora da ficha, gasto calórico estimado e relatório do ano.
 * MET (intensidade): 2024 Adult Compendium of Physical Activities, https://pacompendium.com
 * Calorias = MET x peso em kg x horas. É uma média para adultos, não uma medição da pessoa.
 */
// [km/h, MET]; entre dois pontos, o valor é proporcional.
const WALK=[[3.2,2.8],[4,3],[5,3.8],[6,4.8],[6.8,5.5],[7.6,7],[8.4,8.5]];
const RUN=[[3.2,2.8],[5,3.8],[6,4.8],[6.4,6.5],[7.2,7.8],[8,8.5],[9,9],[9.7,9.3],[10.8,10.5],[11.3,11],[12.1,11.8],[12.9,12],[13.8,12.5],[14.5,13],[15,14.8],[17.7,16.8],[19.3,18.5]];
const RIDE=[[8.9,3.5],[15.1,5.8],[17.6,6.8],[20.9,8],[24.1,10],[28.2,12],[32.2,16.8]];
/** levels: [nome, MET]. speed: com distância, a velocidade define o MET. max: velocidade média, em km/h, acima da qual há erro de digitação. */
const KINDS=[
  {id:'corrida',label:'Corrida',icon:'run',km:true,speed:RUN,max:25,levels:[['Leve',6.5],['Moderada',8.5],['Forte',11]]},
  {id:'caminhada',label:'Caminhada',icon:'walk',km:true,speed:WALK,max:12,levels:[['Passeio',2.8],['Normal',3.8],['Rápida',4.8]]},
  {id:'bicicleta',label:'Bicicleta',icon:'bike',km:true,speed:RIDE,max:70,levels:[['Passeio',4],['Moderada',6.8],['Forte',10]]},
  {id:'futebol',label:'Futebol',icon:'soccer',levels:[['Recreativo',7],['Competitivo',9.5]]},
  {id:'futsal',label:'Futsal',icon:'soccer',levels:[['Normal',7.8]]},
  {id:'volei',label:'Vôlei',icon:'volleyball',levels:[['Recreativo',3],['Competitivo',6]]},
  {id:'volei-praia',label:'Vôlei de praia',icon:'beach',levels:[['Normal',8]]},
  {id:'basquete',label:'Basquete',icon:'basketball',levels:[['Recreativo',7.5],['Jogo',8]]},
  {id:'handebol',label:'Handebol',icon:'handball',levels:[['Normal',8]]},
  {id:'tenis',label:'Tênis',icon:'tennis',levels:[['Duplas',6],['Simples',8]]},
  {id:'tenis-mesa',label:'Tênis de mesa',icon:'table-tennis',levels:[['Normal',4]]},
  {id:'natacao',label:'Natação',icon:'swim',km:true,max:8,levels:[['Leve',5.8],['Moderada',8],['Forte',9.8]]},
  {id:'hidro',label:'Hidroginástica',icon:'pool',levels:[['Normal',5.5]]},
  {id:'luta',label:'Artes marciais',icon:'karate',levels:[['Iniciante',5.3],['Moderada',10.3]]},
  {id:'danca',label:'Dança',icon:'dance-ballroom',levels:[['Lenta',3],['Animada',6]]},
  {id:'trilha',label:'Trilha',icon:'hiking',km:true,max:15,levels:[['Leve',3.8],['Normal',5.3]]},
  {id:'yoga',label:'Ioga',icon:'meditation',levels:[['Normal',2.3]]},
  {id:'pilates',label:'Pilates',icon:'yoga',levels:[['Normal',2.8]]},
  {id:'corda',label:'Pular corda',icon:'jump-rope',levels:[['Leve',8.3],['Moderada',11.8]]},
  {id:'skate',label:'Skate',icon:'skateboard',levels:[['Normal',5]]},
  // Sem valor próprio na tabela: o meio de cada faixa de intensidade.
  {id:'outra',label:'Outra',icon:'dots-horizontal-circle-outline',km:true,max:120,levels:[['Leve',2.5],['Moderada',4.5],['Forte',7]]},
];
const BY_ID=new Map(KINDS.map(k=>[k.id,k]));
const kindOf=id=>BY_ID.get(id)??BY_ID.get('outra');
const activitiesOf=s=>s.activities??[];
const activityName=a=>a.kind==='outra'&&a.name?a.name:kindOf(a.kind).label;

function metAt(table,kmh){
  if(kmh<=table[0][0])return table[0][1];
  for(let i=1;i<table.length;i++){const [x,y]=table[i],[px,py]=table[i-1];if(kmh<=x)return py+(y-py)*(kmh-px)/(x-px);}
  return table[table.length-1][1];
}
const speedOf=(km,seconds)=>km&&seconds?km/(seconds/3600):0;
function activityMet(a){const k=kindOf(a.kind),v=speedOf(a.km,a.seconds);return k.speed&&v?metAt(k.speed,v):(k.levels[a.level]??k.levels[0])[1];}
const burn=(met,kg,seconds)=>met*kg*seconds/3600;
/** Peso medido mais perto da data, de preferência antes dela. */
function weightAt(measures,at){
  let before=null,after=null;
  for(const m of measures){if(!m.values.weight)continue;if(m.at<=at){if(!before||m.at>before.at)before=m;}else if(!after||m.at<after.at)after=m;}
  return (before??after)?.values.weight??null;
}
const activityKcal=(a,kg)=>kg?burn(activityMet(a),kg,a.seconds):null;

const plain=n=>String(n).trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const isCardio=e=>e.timed&&e.group==='Cardio';
/** Aparelhos em que o painel mostra distância. */
const hasDistance=e=>isCardio(e)&&!['escada','pular corda'].includes(plain(e.name));
const MACHINES={'bicicleta ergometrica':6.8,eliptico:5,escada:9.3,'remo ergometrico':5,'pular corda':8.3};
const machineMet=(name,km,seconds)=>plain(name)==='esteira'?(km?metAt(RUN,speedOf(km,seconds)):3.8):MACHINES[plain(name)]??5;
/** Tempo de um treino. Cada série de força conta no máximo 4 min, para um treino esquecido aberto não virar horas de exercício. */
function sessionParts(s){
  let cardio=0,sets=0;
  for(const e of s.entries)if(isCardio(e))cardio+=e.sets.reduce((n,x)=>n+x.reps,0);else sets+=e.sets.length;
  const elapsed=(s.finishedAt-s.startedAt)/1000;
  return {cardio,strength:Math.min(Math.max(0,elapsed-cardio),sets*240)};
}
/** Duração que o app mostra. Um treino que ficou aberto mais de 4 horas foi esquecido: vale a estimativa pelas séries feitas. */
const FORGOTTEN=4*3600;
function sessionSeconds(s){const {cardio,strength}=sessionParts(s),elapsed=(s.finishedAt-s.startedAt)/1000;return elapsed>Math.max(FORGOTTEN,cardio*1.5)?cardio+strength:Math.max(elapsed,cardio);}
function sessionKcal(s,kg){
  if(!kg)return null;
  let total=burn(3.5,kg,sessionParts(s).strength);
  for(const e of s.entries)if(isCardio(e))for(const x of e.sets)total+=burn(machineMet(e.name,x.km,x.reps),kg,x.reps);
  return total;
}
const sessionKm=s=>s.entries.reduce((n,e)=>n+e.sets.reduce((m,x)=>m+(x.km??0),0),0);

const dayKey=at=>{const d=new Date(at);return d.getMonth()*100+d.getDate();};
const yearOf=at=>new Date(at).getFullYear();
/** Anos com registro, do mais novo para o mais antigo. O ano atual sempre aparece. */
function reportYears(student,now=Date.now()){return [...new Set([yearOf(now),...student.sessions.map(s=>yearOf(s.finishedAt)),...activitiesOf(student).map(a=>yearOf(a.at)),...Object.keys(student.steps??{}).map(k=>Number(k.slice(0,4)))])].sort((a,b)=>b-a);}
function yearReport(student,year){
  const sessions=student.sessions.filter(s=>yearOf(s.finishedAt)===year),activities=activitiesOf(student).filter(a=>yearOf(a.at)===year);
  const rows=new Map(),days=new Set(),months=Array.from({length:12},()=>new Set());
  let seconds=0,km=0,kcal=0,known=true,lifted=0,longestRun=0;
  const mark=at=>{days.add(dayKey(at));months[new Date(at).getMonth()].add(dayKey(at));};
  const add=(id,name,icon,at,s,d)=>{const r=rows.get(id)??{id,name,icon,days:new Set(),seconds:0,km:0};r.days.add(dayKey(at));r.seconds+=s;r.km+=d;rows.set(id,r);seconds+=s;km+=d;};
  const spend=v=>{if(v===null)known=false;else kcal+=v;};
  for(const s of sessions){
    mark(s.finishedAt);spend(sessionKcal(s,weightAt(student.measures,s.finishedAt)));
    if(s.entries.some(e=>!isCardio(e)))add('musculacao','Musculação','weight-lifter',s.finishedAt,sessionParts(s).strength,0);
    for(const e of s.entries){
      if(isCardio(e))add('aparelho:'+plain(e.name),e.name,'lightning-bolt',s.finishedAt,e.sets.reduce((n,x)=>n+x.reps,0),e.sets.reduce((n,x)=>n+(x.km??0),0));
      else if(!e.timed)lifted+=e.sets.reduce((n,x)=>n+x.load*x.reps,0);
    }
  }
  for(const a of activities){
    mark(a.at);spend(activityKcal(a,weightAt(student.measures,a.at)));
    add(a.kind==='outra'?'outra:'+plain(activityName(a)):a.kind,activityName(a),kindOf(a.kind).icon,a.at,a.seconds,a.km??0);
    if(a.kind==='corrida')longestRun=Math.max(longestRun,a.km??0);
  }
  return {year,days:days.size,sessions:sessions.length,activities:activities.length,seconds,km,kcal:known&&days.size?kcal:null,lifted,longestRun,steps:stepsSummary(student.steps,year+'-'),months:months.map(m=>m.size),
    rows:[...rows.values()].map(r=>({...r,days:r.days.size})).sort((a,b)=>b.days-a.days||b.seconds-a.seconds)};
}
module.exports={KINDS,kindOf,activitiesOf,activityName,activityMet,activityKcal,weightAt,speedOf,isCardio,hasDistance,sessionParts,sessionSeconds,sessionKcal,sessionKm,reportYears,yearReport};
