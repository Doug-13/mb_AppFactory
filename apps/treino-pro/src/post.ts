import {countSets,formatNumber,newRecords,volume} from '@appfactory/training';
import type {Activity,Session,Student} from '@appfactory/training';
import {activityKcal,activityName,kindOf,sessionKcal,sessionKm,sessionParts,speedOf,weightAt,yearReport} from '@appfactory/training/activities';
import {clock,duration,entryLine,fullDate,kcalText,kmText,plural} from './format';

/** Um dado que a pessoa pode mostrar ou esconder. */
export type PostStat={id:string;label:string;value:string;/** Já vem marcado. */on:boolean};
export type Post={theme:{letter:string}|{icon:string}|{big:string};eyebrow:string;title:string;date:string;stats:PostStat[];/** Uma linha por exercício ou atividade. */lines:{name:string;detail:string}[];linesLabel:string;highlight:string};

export const sessionMinutes=(s:Session)=>Math.max(1,Math.round(Math.max(s.finishedAt-s.startedAt,sessionParts(s).cardio*1000)/60000));
/** Peso e medidas do corpo nunca entram. Calorias saem do peso, por isso começam desmarcadas. */
const stat=(id:string,label:string,value:string|null|false|0|'',on=true):PostStat[]=>value?[{id,label,value,on}]:[];
const kcal=(n:number|null)=>stat('kcal','Calorias (estimativa)',!!n&&n>=1&&kcalText(n),false);

export function sessionPost(s:Session,student:Student):Post{
  const kg=volume(s),km=sessionKm(s),records=newRecords(s,student.sessions.filter(x=>x.finishedAt<s.finishedAt)),best=records.sort((a,b)=>b.load/b.previous-a.load/a.previous)[0];
  return {theme:{letter:s.letter},eyebrow:'Treino concluído',title:s.workoutName,date:fullDate(s.finishedAt),
    stats:[...stat('tempo','Duração',sessionMinutes(s)+' min'),...stat('series','Séries',String(countSets(s))),...stat('peso','Peso levantado',!!kg&&formatNumber(Math.round(kg))+' kg'),...stat('km','Distância',!!km&&kmText(km)),...kcal(sessionKcal(s,weightAt(student.measures,s.finishedAt)))],
    lines:s.entries.map(e=>({name:e.name,detail:e.timed||e.sets.length>4?plural(e.sets.length,'série','séries'):entryLine(e)})),linesLabel:'Exercícios',
    highlight:best?`Nova maior carga: ${best.name}, ${formatNumber(best.load)} kg`:''};
}
export function activityPost(a:Activity,student:Student):Post{
  const speed=speedOf(a.km,a.seconds),pace=['corrida','caminhada','trilha'].includes(a.kind);
  return {theme:{icon:kindOf(a.kind).icon},eyebrow:'Atividade concluída',title:activityName(a),date:fullDate(a.at),
    stats:[...stat('km','Distância',!!a.km&&kmText(a.km)),...stat('tempo','Duração',duration(a.seconds)),...stat('ritmo',pace?'Ritmo por km':'Velocidade média',!!speed&&(pace?clock(Math.round(a.seconds/a.km!)):formatNumber(Math.round(speed*10)/10)+' km/h')),...kcal(activityKcal(a,weightAt(student.measures,a.at)))],
    lines:[],linesLabel:'',highlight:''};
}
export function yearPost(year:number,student:Student):Post{
  const r=yearReport(student,year);
  return {theme:{big:String(r.days)},eyebrow:`Meu ${year}`,title:r.days===1?'dia ativo':'dias ativos',date:'',
    stats:[...stat('tempo','Em movimento',!!r.seconds&&duration(r.seconds)),...stat('km','Distância total',!!r.km&&kmText(r.km)),...stat('passos','Passos',!!r.steps&&formatNumber(r.steps.total)),...stat('peso','Peso levantado',!!r.lifted&&(r.lifted>=10000?formatNumber(Math.round(r.lifted/100)/10)+' t':formatNumber(Math.round(r.lifted))+' kg')),...kcal(r.kcal)],
    lines:r.rows.map(x=>({name:x.name,detail:x.km?kmText(x.km):plural(x.days,'dia','dias')})),linesLabel:'Atividades',highlight:''};
}
