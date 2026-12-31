'use strict';
/** Passos por dia: {'2026-12-31': 8200}. Só guarda dias com passos. */
const pad=n=>String(n).padStart(2,'0');
const dayId=at=>{const d=new Date(at);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());};
const valid=(k,n)=>/^\d{4}-\d{2}-\d{2}$/.test(k)&&Number.isFinite(n)&&n>0;
/** Fica com o maior total de cada dia: o dia só cresce, e dois aparelhos chegam ao mesmo resultado. Sem novidade, devolve o mesmo objeto. */
function mergeSteps(old={},read={}){
  let out=old;
  for(const [k,v] of Object.entries(read)){const n=Math.round(v);if(!valid(k,n)||n<=(out[k]??0))continue;if(out===old)out={...old};out[k]=n;}
  return out;
}
/** Os últimos dias, do mais antigo até hoje, com zero onde não há registro. */
function recentSteps(steps={},days=7,now=Date.now()){
  const d=new Date(now);
  return Array.from({length:days},(_,i)=>{const at=new Date(d.getFullYear(),d.getMonth(),d.getDate()-days+1+i,12).getTime();return {at,count:steps[dayId(at)]??0};});
}
/** total, média dos dias com registro e melhor dia. null quando não há passos. */
function stepsSummary(steps={},prefix=''){
  let total=0,days=0,best=null;
  for(const [k,n] of Object.entries(steps)){if(!k.startsWith(prefix))continue;total+=n;days++;if(!best||n>best.count||(n===best.count&&k<best.day))best={day:k,count:n};}
  return days?{total,days,average:Math.round(total/days),best}:null;
}
/** 12h do dia, no fuso do aparelho. */
const dayTime=id=>{const [y,m,d]=id.split('-').map(Number);return new Date(y,m-1,d,12).getTime();};
module.exports={dayId,dayTime,mergeSteps,recentSteps,stepsSummary};
