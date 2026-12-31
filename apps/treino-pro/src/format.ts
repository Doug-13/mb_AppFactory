import {formatNumber} from '@appfactory/training';
import type {DoneEntry,PlanExercise} from '@appfactory/training';
const MONTHS=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
export const WEEKDAYS=['S','T','Q','Q','S','S','D'];
const LONG=['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
export function shortDate(at:number){const d=new Date(at);return d.getDate()+' '+MONTHS[d.getMonth()];}
export function fullDate(at:number){return shortDate(at)+' '+new Date(at).getFullYear();}
export function relativeDay(at:number,now=Date.now()){
  const a=new Date(at),b=new Date(now);a.setHours(0,0,0,0);b.setHours(0,0,0,0);
  const days=Math.round((b.getTime()-a.getTime())/86400000);
  return days===0?'hoje':days===1?'ontem':days>1&&days<7?LONG[a.getDay()]!:days>=0&&days<60?`há ${days} dias`:fullDate(at);
}
export const clock=(seconds:number)=>{const s=Math.max(0,Math.floor(seconds)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=String(s%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${r}`:`${m}:${r}`;};
export const seconds=(n:number)=>n<60?`${n} s`:n%60?`${Math.floor(n/60)} min ${n%60} s`:`${n/60} min`;
export const restLabel=(n:number)=>n===0?'Sem':n<60?`${n} s`:clock(n);
export const plural=(n:number,one:string,many:string)=>`${n} ${n===1?one:many}`;
export function planLine(e:PlanExercise){
  const amount=e.timed?(/^\d+$/.test(e.reps)?seconds(Number(e.reps)):e.reps+' s'):e.reps;
  return `${e.sets} × ${amount}`+(e.load?` · ${formatNumber(e.load)} kg`:'');
}
export function entryLine(e:DoneEntry){return e.sets.map(s=>(s.load?formatNumber(s.load)+' kg × ':'')+(e.timed?seconds(s.reps):formatNumber(s.reps)+(s.load?'':' rep'))+(s.km?' · '+formatNumber(s.km)+' km':'')).join(', ');}
export const timeLabel=(minutes:number)=>`${String(Math.floor(minutes/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;
export const duration=(n:number)=>{const m=Math.round(n/60),h=Math.floor(m/60);return h?`${formatNumber(h)} h${m%60?' '+m%60+' min':''}`:`${m} min`;};
/** Arredonda para a dezena: a conta é uma estimativa. */
export const kcalText=(n:number)=>formatNumber(n<10?Math.round(n):Math.round(n/10)*10)+' kcal';
/** Uma casa decimal basta para somas de distância. */
export const kmText=(n:number)=>formatNumber(Math.round(n*10)/10)+' km';
