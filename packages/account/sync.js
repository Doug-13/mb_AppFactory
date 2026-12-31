'use strict';
/**
 * Regras da cópia na conta, sem rede nem React, para testar com Node.
 * O aparelho é a fonte do uso diário; o servidor guarda uma linha por registro.
 * Conflito: a edição feita aqui e ainda não enviada vence. Conteúdo sempre vence exclusão.
 */
const PAGE=500;
const emptyMeta=()=>({cursor:0,synced:{},orphans:{}});
// O Postgres muda a ordem das chaves do JSON, então a comparação usa sempre a mesma ordem.
function canonical(v){
  if(Array.isArray(v))return '['+v.map(x=>canonical(x===undefined?null:x)).join(',')+']';
  if(v&&typeof v==='object')return '{'+Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
  return JSON.stringify(v===undefined?null:v);
}
function fingerprint(data){
  const s=canonical(data);let a=0xdeadbeef,b=0x41c6ce57;
  for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677);}
  a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);
  return s.length.toString(36)+'.'+(a>>>0).toString(36)+'.'+(b>>>0).toString(36);
}
async function pullAll(remote,cursor){
  const all=[];
  for(;;){
    const rows=await remote.pull(cursor);
    if(!rows.length)return all;
    all.push(...rows);cursor=rows[rows.length-1].seq;
    if(rows.length<PAGE)return all;
  }
}
function applyRemote(local,meta,rows){
  const records=new Map(local),synced={...meta.synced};let cursor=meta.cursor,changed=false;
  for(const row of rows){
    cursor=Math.max(cursor,row.seq);
    const {key}=row,has=records.has(key),mine=has?fingerprint(records.get(key)):undefined,theirs=row.deleted?undefined:fingerprint(row.data);
    if(mine===theirs){if(theirs===undefined)delete synced[key];else synced[key]=theirs;continue;}
    // Eco do que este aparelho já tinha enviado ou lido: o que mudou aqui depois disso ainda vale.
    if(theirs===synced[key])continue;
    const untouched=mine===synced[key];
    if(row.deleted){
      if(untouched){records.delete(key);changed=true;}
      delete synced[key];
    }else{
      if(untouched||!has){records.set(key,row.data);changed=true;}
      synced[key]=theirs;
    }
  }
  return {records,meta:{...meta,cursor,synced},changed};
}
function pendingRows(local,meta){
  const rows=[];
  for(const [key,data] of local)if(meta.synced[key]!==fingerprint(data))rows.push({key,data,deleted:false});
  for(const key of Object.keys(meta.synced))if(!local.has(key)&&!(key in meta.orphans))rows.push({key,data:null,deleted:true});
  return rows;
}
function markPushed(meta,rows){
  const synced={...meta.synced};
  for(const r of rows){if(r.deleted)delete synced[r.key];else synced[r.key]=fingerprint(r.data);}
  return {...meta,synced};
}
function batches(rows,size=100){const out=[];for(let i=0;i<rows.length;i+=size)out.push(rows.slice(i,i+size));return out;}
module.exports={emptyMeta,fingerprint,pullAll,applyRemote,pendingRows,markPushed,batches};
