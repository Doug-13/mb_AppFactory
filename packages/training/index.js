'use strict';
const MAX_WORKOUTS = 7;
const MAX_EXERCISES = 30;

const METRICS = [
  {key:'weight',label:'Peso',unit:'kg'},
  {key:'fat',label:'Gordura corporal',unit:'%'},
  {key:'chest',label:'Peito',unit:'cm'},
  {key:'waist',label:'Cintura',unit:'cm'},
  {key:'abdomen',label:'Abdômen',unit:'cm'},
  {key:'hips',label:'Quadril',unit:'cm'},
  {key:'arm',label:'Braço',unit:'cm'},
  {key:'thigh',label:'Coxa',unit:'cm'},
  {key:'calf',label:'Panturrilha',unit:'cm'},
];
const LIBRARY = [
  {group:'Peito',names:['Supino reto com barra','Supino reto com halteres','Supino inclinado com halteres','Supino máquina','Crucifixo com halteres','Voador (peck deck)','Crossover na polia','Flexão de braços']},
  {group:'Costas',names:['Puxada frontal','Puxada com triângulo','Remada baixa','Remada curvada','Remada unilateral','Remada máquina','Barra fixa','Pulldown com corda']},
  {group:'Pernas',names:['Agachamento livre','Agachamento no smith','Leg press 45°','Cadeira extensora','Mesa flexora','Cadeira flexora','Levantamento terra','Stiff','Passada (avanço)','Agachamento búlgaro','Cadeira adutora','Cadeira abdutora','Elevação pélvica','Glúteo na polia']},
  {group:'Panturrilha',names:['Panturrilha em pé','Panturrilha sentado','Panturrilha no leg press']},
  {group:'Ombros',names:['Desenvolvimento com halteres','Desenvolvimento máquina','Elevação lateral','Elevação frontal','Crucifixo inverso','Encolhimento','Remada alta']},
  {group:'Bíceps',names:['Rosca direta','Rosca alternada','Rosca martelo','Rosca scott','Rosca concentrada','Rosca na polia']},
  {group:'Tríceps',names:['Tríceps na polia','Tríceps corda','Tríceps testa','Tríceps francês','Tríceps banco','Mergulho nas paralelas']},
  {group:'Abdômen',names:['Abdominal supra','Abdominal infra','Abdominal máquina','Abdominal oblíquo','Prancha','Prancha lateral']},
  {group:'Cardio',names:['Esteira','Bicicleta ergométrica','Elíptico','Escada','Remo ergométrico','Pular corda']},
];
const CARDIO = LIBRARY[LIBRARY.length-1].names;
const TIMED = ['Prancha','Prancha lateral',...CARDIO];

let counter = 0;
function newId() { return Date.now().toString(36)+(counter++%1296).toString(36)+Math.random().toString(36).slice(2,8); }
function letterOf(index) { return String.fromCharCode(65+index); }
function key(name) { return String(name).trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' '); }

function parseNumber(text, max = 9999) {
  const s = String(text).trim();
  if (!s) return null;
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(s)) throw new Error('Use apenas números, como 72 ou 72,5.');
  const n = Number(s.replace(',','.'));
  if (n > max) throw new Error('O valor máximo é '+formatNumber(max)+'.');
  return n;
}
function formatNumber(value) {
  const [whole,fraction] = String(Math.round(value*100)/100).split('.');
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g,'.')+(fraction?','+fraction:'');
}
/** Cardio é medido em minutos na tela; o histórico e a troca por código guardam sempre segundos. */
const MAX_MINUTES = 600;
const MAX_KM = 500;
function usesMinutes(e) { return e.timed && e.group==='Cardio'; }
function minutesText(seconds) { return inputNumber(seconds/60); }
function minutesToSeconds(text) { return Math.round((parseNumber(text,MAX_MINUTES)||0)*60); }
/** Texto que pode voltar para um campo editável: sem separador de milhar. */
function inputNumber(value) { return String(Math.round(value*100)/100).replace('.',','); }

function emptyStudent(name, now = Date.now()) {
  return {id:newId(),coachRef:null,name:name.trim(),goal:'',height:null,notes:'',createdAt:now,workouts:[],measures:[],sessions:[],activities:[]};
}
function newExercise(name, group) {
  const timed = TIMED.includes(name);
  const cardio = group==='Cardio';
  return {id:newId(),name,group,sets:cardio?1:3,reps:cardio?'600':timed?'30':'10-12',load:null,rest:cardio?0:60,note:'',timed};
}
function templateAB() {
  const make = (name,items) => ({id:newId(),name,exercises:items.map(([n,g])=>newExercise(n,g))});
  return [
    make('Peito, ombros e tríceps',[['Supino máquina','Peito'],['Voador (peck deck)','Peito'],['Desenvolvimento máquina','Ombros'],['Elevação lateral','Ombros'],['Tríceps na polia','Tríceps'],['Prancha','Abdômen']]),
    make('Pernas, costas e bíceps',[['Leg press 45°','Pernas'],['Cadeira extensora','Pernas'],['Mesa flexora','Pernas'],['Puxada frontal','Costas'],['Remada baixa','Costas'],['Rosca direta','Bíceps']]),
  ];
}

function latest(sessions) { return sessions.reduce((a,b)=>!a||b.finishedAt>a.finishedAt?b:a,null); }
/** Índice do próximo treino na sequência A, B, C... ou -1 se não houver treino com exercícios. */
function nextWorkoutIndex({workouts,sessions}) {
  const n = workouts.length;
  if (!workouts.some(w=>w.exercises.length)) return -1;
  const last = latest(sessions);
  let start = 0;
  if (last) {
    let i = workouts.findIndex(w=>w.id===last.workoutId);
    if (i < 0) i = last.letter.charCodeAt(0)-65;
    if (i >= 0) start = (i+1)%n;
  }
  for (let k=0;k<n;k++) { const i=(start+k)%n; if (workouts[i].exercises.length) return i; }
  return -1;
}
function lastEntry(sessions, name) {
  const k = key(name);
  let found = null;
  for (const s of sessions) {
    if (found && s.finishedAt <= found.at) continue;
    const entry = s.entries.find(e=>key(e.name)===k);
    if (entry) found = {at:s.finishedAt,entry};
  }
  return found;
}
function startSession(student, index, now = Date.now()) {
  const w = student.workouts[index];
  if (!w || !w.exercises.length) throw new Error('Este treino ainda não tem exercícios.');
  return {id:newId(),workoutId:w.id,letter:letterOf(index),workoutName:w.name,startedAt:now,entries:w.exercises.map(e=>{
    const last = lastEntry(student.sessions,e.name);
    const planned = (String(e.reps).match(/\d+/)||[''])[0];
    const minutes = usesMinutes(e);
    return {exerciseId:e.id,name:e.name,group:e.group,timed:e.timed,minutes,sets:Array.from({length:e.sets},(_,i)=>{
      const old = last && last.entry.timed===e.timed ? last.entry.sets[Math.min(i,last.entry.sets.length-1)] : null;
      const load = old ? old.load : e.load;
      return {load:load?inputNumber(load):'',reps:minutes&&planned?minutesText(Number(planned)):planned,done:false};
    })};
  })};
}
function finishSession(active, now = Date.now()) {
  const entries = [];
  for (const e of active.entries) {
    const sets = e.sets.filter(s=>s.done).map(s=>{const km=e.minutes&&s.km?parseNumber(s.km,MAX_KM):0;return {load:parseNumber(s.load)||0,reps:e.minutes?minutesToSeconds(s.reps):parseNumber(s.reps)||0,...(km?{km}:{})};});
    if (sets.length) entries.push({name:e.name,group:e.group,timed:e.timed,sets});
  }
  if (!entries.length) throw new Error('Marque pelo menos uma série antes de concluir.');
  return {id:active.id,workoutId:active.workoutId,letter:active.letter,workoutName:active.workoutName,startedAt:active.startedAt,finishedAt:Math.max(now,active.startedAt),entries};
}
const top = entry => entry.sets.reduce((m,s)=>Math.max(m,s.load),0);
/** Só conta recorde quando já existe uma carga anterior para comparar. */
function newRecords(session, history) {
  const records = [];
  for (const e of session.entries) {
    const load = top(e);
    const previous = loadHistory(history.filter(s=>s.id!==session.id),e.name).reduce((m,p)=>Math.max(m,p.value),0);
    if (previous > 0 && load > previous) records.push({name:e.name,load,previous});
  }
  return records;
}
function volume(session) { return session.entries.reduce((t,e)=>t+(e.timed?0:e.sets.reduce((s,x)=>s+x.load*x.reps,0)),0); }
function countSets(session) { return session.entries.reduce((t,e)=>t+e.sets.length,0); }
function loadHistory(sessions, name) {
  const k = key(name);
  return sessions.map(s=>({at:s.finishedAt,value:s.entries.filter(e=>key(e.name)===k).reduce((m,e)=>Math.max(m,top(e)),0)})).filter(p=>p.value>0).sort((a,b)=>a.at-b.at);
}
/** Exercícios já feitos com carga, do mais treinado para o menos. */
function trainedExercises(sessions) {
  const seen = new Map();
  for (const s of [...sessions].sort((a,b)=>b.finishedAt-a.finishedAt)) for (const e of s.entries) {
    if (!top(e)) continue;
    const k = key(e.name), old = seen.get(k);
    if (old) old.count++; else seen.set(k,{name:e.name,count:1});
  }
  return [...seen.values()].sort((a,b)=>b.count-a.count).map(x=>x.name);
}
/** Segunda-feira, 0h, no fuso do aparelho. */
function weekStart(at) { const d=new Date(at); d.setHours(0,0,0,0); d.setDate(d.getDate()-(d.getDay()+6)%7); return d.getTime(); }
function addDays(at, days) { const d=new Date(at); d.setDate(d.getDate()+days); return d.getTime(); }
function weekDays(sessions, now = Date.now()) {
  const start = weekStart(now);
  return Array.from({length:7},(_,i)=>{const at=addDays(start,i),end=addDays(start,i+1);return {at,letters:sessions.filter(s=>s.finishedAt>=at&&s.finishedAt<end).sort((a,b)=>a.finishedAt-b.finishedAt).map(s=>s.letter)};});
}
function weeklyCounts(sessions, weeks, now = Date.now()) {
  const start = weekStart(now);
  return Array.from({length:weeks},(_,i)=>{const at=addDays(start,(i-weeks+1)*7),end=addDays(at,7);return {at,count:sessions.filter(s=>s.finishedAt>=at&&s.finishedAt<end).length};});
}
function metricHistory(measures, k) { return measures.filter(m=>m.values[k]!==undefined).map(m=>({at:m.at,value:m.values[k]})).sort((a,b)=>a.at-b.at); }
function bmi(weight, heightCm) { const h=heightCm/100; return Math.round(weight/(h*h)*10)/10; }

// Código de troca: TRAININGUP1.<json em base64url>.<verificador>. TREINOPRO1 é o começo usado antes da troca de nome, e ainda é aceito.
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function toBase64(text) {
  const bytes = unescape(encodeURIComponent(text));
  let out = '';
  for (let i=0;i<bytes.length;i+=3) {
    const a=bytes.charCodeAt(i), b=bytes.charCodeAt(i+1), c=bytes.charCodeAt(i+2);
    out += ALPHABET[a>>2]+ALPHABET[(a&3)<<4|(b>>4)];
    if (i+1<bytes.length) out += ALPHABET[(b&15)<<2|(c>>6)];
    if (i+2<bytes.length) out += ALPHABET[c&63];
  }
  return out;
}
function fromBase64(text) {
  let out='', bits=0, value=0;
  for (const ch of text) { value=(value<<6|ALPHABET.indexOf(ch))&0xffffff; bits+=6; if (bits>=8) { bits-=8; out+=String.fromCharCode(value>>bits&255); } }
  return decodeURIComponent(escape(out));
}
function checksum(text) { let h=5381; for (let i=0;i<text.length;i++) h=(h*33^text.charCodeAt(i))>>>0; return h.toString(36); }
function pack(data) { const body=toBase64(JSON.stringify(data)); return 'TRAININGUP1.'+body+'.'+checksum(body); }

const packMeasures = list => [...list].sort((a,b)=>b.at-a.at).slice(0,24).map(m=>[m.id,m.at,METRICS.map(x=>m.values[x.key]??0)]);
function encodePlan(s) {
  if (!s.workouts.some(w=>w.exercises.length)) throw new Error('Monte pelo menos um treino antes de enviar.');
  return pack({k:'p',r:s.id,n:s.name,g:s.goal,h:s.height,w:s.workouts.map(w=>[w.id,w.name,w.exercises.map(e=>[e.id,e.name,e.group,e.sets,e.reps,e.load,e.rest,e.note,e.timed?1:0])]),m:packMeasures(s.measures)});
}
function encodeProgress(s) {
  const activities = [...(s.activities??[])].sort((a,b)=>b.at-a.at).slice(0,20);
  if (!s.sessions.length && !s.measures.length && !activities.length) throw new Error('Ainda não há treinos, atividades nem medidas para enviar.');
  const recent = [...s.sessions].sort((a,b)=>b.finishedAt-a.finishedAt).slice(0,12);
  return pack({k:'e',r:s.coachRef,n:s.name,m:packMeasures(s.measures),s:recent.map(x=>[x.id,x.workoutId,x.letter,x.workoutName,x.startedAt,x.finishedAt,x.entries.map(e=>[e.name,e.group,e.timed?1:0,e.sets.map(t=>t.km?[t.load,t.reps,t.km]:[t.load,t.reps])])]),a:activities.map(x=>[x.id,x.kind,x.name??'',x.at,x.seconds,x.km,x.level,x.note])});
}

const invalid = () => new Error('Este código está incompleto ou foi alterado. Copie a mensagem inteira e tente de novo.');
const str = (v,max) => { if (typeof v!=='string') throw invalid(); return v.slice(0,max); };
const num = (v,max) => { if (typeof v!=='number'||!Number.isFinite(v)||v<0||v>max) throw invalid(); return v; };
const list = (v,max) => { if (!Array.isArray(v)||v.length>max) throw invalid(); return v; };
const TIME = 8640000000000000;
const readMeasures = v => list(v,24).map(m=>{ list(m,3); const values={}; list(m[2],METRICS.length).forEach((x,i)=>{ if (num(x,999)>0) values[METRICS[i].key]=x; }); return {id:str(m[0],40),at:num(m[1],TIME),values}; });
const readActivities = v => list(v,20).map(a=>{list(a,8);return {id:str(a[0],40),kind:str(a[1],20),name:str(a[2],40),at:num(a[3],TIME),seconds:num(a[4],86400),km:a[5]===null?null:num(a[5],MAX_KM),level:Math.round(num(a[6],9)),note:str(a[7],300)};});
function decodeCode(text) {
  const match = /(?:TRAININGUP1|TREINOPRO1)\.([A-Za-z0-9_-]+)\.([0-9a-z]+)/.exec(String(text));
  if (!match) throw new Error('Não encontrei um código do TrainingUp neste texto. Copie a mensagem inteira que você recebeu.');
  if (checksum(match[1])!==match[2]) throw invalid();
  let d;
  try { d=JSON.parse(fromBase64(match[1])); } catch { throw invalid(); }
  if (!d || typeof d!=='object') throw invalid();
  const height = d.h==null?null:num(d.h,300);
  if (d.k==='p') return {kind:'plan',ref:str(d.r,40),name:str(d.n,80),goal:str(d.g,200),height,measures:readMeasures(d.m),workouts:list(d.w,MAX_WORKOUTS).map(w=>{list(w,3);return {id:str(w[0],40),name:str(w[1],80),exercises:list(w[2],MAX_EXERCISES).map(e=>{list(e,9);return {id:str(e[0],40),name:str(e[1],80),group:str(e[2],40),sets:Math.max(1,Math.round(num(e[3],20))),reps:str(e[4],20),load:e[5]===null?null:num(e[5],9999),rest:Math.round(num(e[6],3600)),note:str(e[7],300),timed:e[8]===1};})};})};
  if (d.k==='e') return {kind:'progress',ref:d.r===null?null:str(d.r,40),name:str(d.n,80),measures:readMeasures(d.m),sessions:list(d.s,12).map(x=>{list(x,7);const letter=str(x[2],1);if(!/^[A-Z]$/.test(letter))throw invalid();return {id:str(x[0],40),workoutId:str(x[1],40),letter,workoutName:str(x[3],80),startedAt:num(x[4],TIME),finishedAt:num(x[5],TIME),entries:list(x[6],MAX_EXERCISES).map(e=>{list(e,4);return {name:str(e[0],80),group:str(e[1],40),timed:e[2]===1,sets:list(e[3],20).map(t=>{list(t,3);return {load:num(t[0],9999),reps:num(t[1],MAX_MINUTES*60),...(t[2]?{km:num(t[2],MAX_KM)}:{})};})};})};}),activities:readActivities(d.a??[])};
  throw invalid();
}
const merge = (mine,theirs) => { const ids=new Set(mine.map(x=>x.id)); return [...mine,...theirs.filter(x=>!ids.has(x.id))]; };
/** Troca os treinos pelos do professor e mantém todo o histórico do aluno. */
function applyPlan(student, plan) {
  return {...student,coachRef:plan.ref,name:student.name||plan.name,goal:plan.goal||student.goal,height:plan.height??student.height,workouts:plan.workouts,measures:merge(student.measures,plan.measures)};
}
function applyProgress(student, progress) {
  if (progress.ref && progress.ref!==student.id) throw new Error('Este código é de '+(progress.name||'outra pessoa')+' e não corresponde ao cadastro de '+student.name+'.');
  const mine = student.activities??[];
  const sessions = merge(student.sessions,progress.sessions), measures = merge(student.measures,progress.measures), activities = merge(mine,progress.activities);
  return {student:{...student,sessions,measures,activities},added:sessions.length-student.sessions.length+measures.length-student.measures.length+activities.length-mine.length};
}
/** Horários dos próximos lembretes de treino. Pula hoje se a pessoa já treinou. Dias: 0 = segunda, 6 = domingo. */
function trainingReminders({days,time}, sessions, now = Date.now(), weeks = 4) {
  if (!days.length) return [];
  const today = new Date(now); today.setHours(0,0,0,0);
  const trained = sessions.some(s=>s.finishedAt>=today.getTime()&&s.finishedAt<=now);
  const out = [];
  for (let i=0;i<weeks*7;i++) {
    const at = new Date(today.getFullYear(),today.getMonth(),today.getDate()+i,Math.floor(time/60),time%60);
    if (days.includes((at.getDay()+6)%7) && at.getTime()>now && !(i===0&&trained)) out.push(at.getTime());
  }
  return out;
}
/** Próximo lembrete de medidas, contado a partir da última medição. */
function measureReminder(every, measures, time, now = Date.now()) {
  if (!every || !measures.length) return null;
  const last = new Date(measures.reduce((m,x)=>Math.max(m,x.at),0));
  for (let k=1;;k++) {
    const at = new Date(last.getFullYear(),last.getMonth(),last.getDate()+every*k,Math.floor(time/60),time%60).getTime();
    if (at>now) return at;
  }
}
const {figure,bodyMap}=require('./figures');
module.exports={usesMinutes,minutesText,minutesToSeconds,MAX_MINUTES,MAX_KM,trainingReminders,measureReminder,figure,bodyMap,METRICS,LIBRARY,TIMED,MAX_WORKOUTS,MAX_EXERCISES,newId,letterOf,parseNumber,formatNumber,emptyStudent,newExercise,templateAB,nextWorkoutIndex,lastEntry,startSession,finishSession,newRecords,volume,countSets,loadHistory,trainedExercises,weekStart,weekDays,weeklyCounts,metricHistory,bmi,encodePlan,encodeProgress,decodeCode,applyPlan,applyProgress};
