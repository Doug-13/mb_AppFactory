import React,{createContext,useCallback,useContext,useEffect,useMemo,useRef,useState} from 'react';
import {AppState} from 'react-native';
import {recordRemote,useAccount} from '@appfactory/account';
import {applyRemote,batches,emptyMeta,markPushed,pendingRows,pullAll} from '@appfactory/account/sync';
import type {SyncMeta} from '@appfactory/account/sync';
import {readJson,removeKey,writeJson} from '@appfactory/database';
import {emptyStudent,letterOf,nextWorkoutIndex} from '@appfactory/training';
import type {ActiveSession,Student} from '@appfactory/training';
import {combine,fromRecords,toRecords} from '@appfactory/training/records';
import type {Data} from '@appfactory/training/records';

const APP='treino-pro';
/** solo: aluno independente. coach: professor ou academia, com vários alunos no mesmo aparelho. */
export type Mode='solo'|'coach';
export type RosterItem={id:string;name:string;goal:string;next:string|null;workouts:number;lastAt:number|null};
type Index={version:1;mode:Mode|null;ownerName:string;soloId:string|null;roster:RosterItem[]};
/** '' são os dados de quem usa sem conta. Cada conta tem os seus, para nunca misturar pessoas no mesmo aparelho. */
const indexKey=(owner:string)=>owner?'treino-pro:v1@'+owner:'treino-pro:v1';
const studentKey=(owner:string,id:string)=>indexKey(owner)+':student:'+id;
const activeKey=(owner:string,id:string)=>indexKey(owner)+':active:'+id;
const metaKey=(owner:string)=>indexKey(owner)+':sync';
const initial:Index={version:1,mode:null,ownerName:'',soloId:null,roster:[]};
/** saved: tudo na conta. waiting: há algo a enviar. failed: a última tentativa não deu certo. */
export type SyncState='off'|'waiting'|'saved'|'failed';

function summary(s:Student):RosterItem{
  const next=nextWorkoutIndex(s);
  return {id:s.id,name:s.name,goal:s.goal,next:next<0?null:letterOf(next),workouts:s.workouts.length,lastAt:s.sessions.reduce<number|null>((m,x)=>m===null||x.finishedAt>m?x.finishedAt:m,null)};
}

const toIndex=(d:Data):Index=>({version:1,mode:d.mode,ownerName:d.ownerName,soloId:d.soloId,roster:d.students.map(summary)});
async function readData(owner:string,index:Index):Promise<Data>{
  const students=await Promise.all(index.roster.map(r=>readJson<Student|null>(studentKey(owner,r.id),null)));
  // Um aluno que não abriu não pode virar "aluno excluído" na conta.
  if(students.some(s=>!s))throw new Error('Não encontrei os dados de um aluno.');
  return {mode:index.mode,ownerName:index.ownerName,soloId:index.soloId,students:students as Student[]};
}
async function clearData(owner:string,index:Index){
  await removeKey(indexKey(owner));await removeKey(metaKey(owner));
  for(const r of index.roster){await removeKey(studentKey(owner,r.id));await removeKey(activeKey(owner,r.id));}
}

function useStoreValue(){
  const account=useAccount();
  const client=account.client,uid=account.status==='signedIn'?account.user?.id??'':account.status==='loading'?null:'';
  const [index,setIndex]=useState<Index>(initial);
  const [student,setStudent]=useState<Student|null>(null);
  const [active,setActive]=useState<ActiveSession|null>(null);
  const [loaded,setLoaded]=useState(false);
  const [failure,setFailure]=useState('');
  const [saveFailed,setSaveFailed]=useState(false);
  /** Primeira entrada neste aparelho: o app espera o histórico da conta antes de abrir. */
  const [restore,setRestore]=useState<'idle'|'working'|'failed'>('idle');
  const [sync,setSync]=useState<SyncState>('off');
  const [attempt,setAttempt]=useState(0);
  const [opened,setOpened]=useState<string|null>(null);
  const owner=useRef('');
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const later=useRef<(ms:number)=>void>(()=>{});
  const indexRef=useRef(initial);
  const studentRef=useRef<Student|null>(null);
  const queue=useRef<Promise<unknown>>(Promise.resolve());
  /** Uma gravação por vez, para que uma antiga nunca passe por cima de uma nova. */
  const enqueue=useCallback(<T,>(job:()=>Promise<T>):Promise<T>=>{const run=queue.current.then(job,job);queue.current=run.catch(()=>{});return run;},[]);

  const saveIndex=useCallback(async(next:Index)=>{await writeJson(indexKey(owner.current),next);indexRef.current=next;setIndex(next);later.current(4000);},[]);
  const saveStudent=useCallback(async(next:Student)=>{
    await writeJson(studentKey(owner.current,next.id),next);
    if(studentRef.current?.id===next.id){studentRef.current=next;setStudent(next);}
    const item=summary(next),old=indexRef.current.roster;
    await saveIndex({...indexRef.current,roster:old.some(r=>r.id===next.id)?old.map(r=>r.id===next.id?item:r):[...old,item]});
  },[saveIndex]);

  const load=useCallback(async(id:string)=>{
    const s=await readJson<Student|null>(studentKey(owner.current,id),null);
    if(!s)throw new Error('Não encontrei os dados deste aluno.');
    const a=await readJson<ActiveSession|null>(activeKey(owner.current,id),null);
    studentRef.current=s;setStudent(s);
    // Se o app fechou logo após concluir, o treino já está no histórico.
    setActive(a&&!s.sessions.some(x=>x.id===a.id)?a:null);
  },[]);
  const openStudent=useCallback((id:string)=>enqueue(()=>load(id)),[enqueue,load]);

  useEffect(()=>{
    if(uid===null)return;
    let alive=true;
    setLoaded(false);setFailure('');setRestore('idle');setSync(uid?'waiting':'off');
    void enqueue(async()=>{
      if(!alive)return;
      owner.current=uid;indexRef.current=initial;studentRef.current=null;
      setIndex(initial);setStudent(null);setActive(null);
      let i=await readJson<Index|null>(indexKey(uid),null);
      if(uid&&client){
        const before=await readJson<Index|null>(indexKey(''),null);
        if(!i||before?.mode){
          let data:Data;
          if(i)data=await readData(uid,i);
          else{
            setRestore('working');
            try{
              const applied=applyRemote(new Map(),emptyMeta(),await pullAll(recordRemote(client,APP),0)),built=fromRecords(applied.records);
              data=built.data;await writeJson(metaKey(uid),{...applied.meta,orphans:built.orphans});
            }catch{if(alive)setRestore('failed');return;}
          }
          // Leva para a conta o que a pessoa já tinha feito sem ela. Se o app fechar no meio, repete sem duplicar.
          if(before?.mode){
            const joined=combine(data,await readData('',before));data=joined.data;
            for(const r of before.roster){const running=await readJson<ActiveSession|null>(activeKey('',r.id),null);if(running)await writeJson(activeKey(uid,joined.moved?.from===r.id?joined.moved.to:r.id),running);}
          }
          for(const s of data.students)await writeJson(studentKey(uid,s.id),s);
          i=toIndex(data);await writeJson(indexKey(uid),i);
          if(before?.mode)await clearData('',before);
        }
      }
      if(!alive)return;
      i=i??initial;indexRef.current=i;setIndex(i);
      if(i.mode==='solo'&&i.soloId&&i.roster.some(r=>r.id===i!.soloId))await load(i.soloId);
      setRestore('idle');setOpened(uid);setLoaded(true);
    }).catch(e=>{if(alive){setFailure(e instanceof Error?e.message:String(e));setOpened(uid);setLoaded(true);}});
    return()=>{alive=false;};
  },[uid,client,attempt,enqueue,load]);

  // No instante da troca de conta ainda há dados da anterior na memória.
  const ready=loaded&&opened===uid;

  /** Busca o que mudou em outros aparelhos e envia o que mudou aqui. A rede fica fora da fila, para não travar o uso. */
  useEffect(()=>{
    if(!uid||!client||!ready||failure)return;
    let alive=true,running=false,again=false;
    const remote=recordRemote(client,APP),key=metaKey(uid);
    const run=async()=>{
      if(running){again=true;return;}
      running=true;again=false;
      try{
        const rows=await pullAll(remote,(await readJson<SyncMeta>(key,emptyMeta())).cursor);
        const todo=await enqueue(async()=>{
          if(!alive)return [];
          const data=await readData(uid,indexRef.current),local=toRecords(data),meta=await readJson<SyncMeta>(key,emptyMeta());
          for(const [k,v] of Object.entries(meta.orphans))if(!local.has(k))local.set(k,v);
          const applied=applyRemote(local,meta,rows),built=fromRecords(applied.records);
          if(applied.changed){
            const kept=new Set(built.data.students.map(s=>s.id)),gone=indexRef.current.roster.filter(r=>!kept.has(r.id));
            for(const s of built.data.students)await writeJson(studentKey(uid,s.id),s);
            const next=toIndex(built.data);
            await writeJson(indexKey(uid),next);indexRef.current=next;setIndex(next);
            for(const r of gone){await removeKey(studentKey(uid,r.id));await removeKey(activeKey(uid,r.id));}
            const open=studentRef.current?.id??(next.mode==='solo'?next.soloId:null),fresh=built.data.students.find(s=>s.id===open)??null;
            studentRef.current=fresh;setStudent(fresh);if(!fresh)setActive(null);
          }
          const nextMeta={...applied.meta,orphans:built.orphans};
          if(rows.length)await writeJson(key,nextMeta);
          return pendingRows(toRecords(built.data),nextMeta);
        });
        for(const part of batches(todo)){
          if(!alive)return;
          await remote.push(part);
          await enqueue(async()=>writeJson(key,markPushed(await readJson<SyncMeta>(key,emptyMeta()),part)));
        }
        if(alive&&!again&&!timer.current)setSync('saved');
      }catch{
        if(alive){setSync('failed');later.current(60000);}
      }finally{running=false;}
      if(alive&&again)later.current(500);
    };
    later.current=ms=>{if(!alive)return;if(ms<60000)setSync('waiting');if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>{timer.current=null;void run();},ms);};
    void run();
    const sub=AppState.addEventListener('change',s=>{if(s==='active'||s==='background')void run();});
    return()=>{alive=false;sub.remove();later.current=()=>{};if(timer.current)clearTimeout(timer.current);timer.current=null;};
  },[uid,client,ready,failure,enqueue]);
  /** Depois de excluir a conta, os dados continuam no aparelho, sem conta. */
  const releaseAccount=useCallback(()=>enqueue(async()=>{
    const from=owner.current,i=indexRef.current;if(!from)return;
    for(const r of i.roster){
      const s=await readJson<Student|null>(studentKey(from,r.id),null),a=await readJson<ActiveSession|null>(activeKey(from,r.id),null);
      if(s)await writeJson(studentKey('',r.id),s);if(a)await writeJson(activeKey('',r.id),a);
    }
    await writeJson(indexKey(''),i);await clearData(from,i);
  }),[enqueue]);
  const retry=useCallback(()=>setAttempt(n=>n+1),[]);

  const setMode=useCallback((mode:Mode,ownerName:string,prepare?:(s:Student)=>Student)=>enqueue(async()=>{
    let next:Index={...indexRef.current,mode,ownerName:ownerName.trim()};
    if(mode==='solo'){
      if(!next.soloId){const blank=emptyStudent(next.ownerName),s=prepare?prepare(blank):blank;await writeJson(studentKey(owner.current,s.id),s);next={...next,soloId:s.id,roster:[...next.roster,summary(s)]};}
      await load(next.soloId!);
    }
    await saveIndex(next);
  }),[enqueue,load,saveIndex]);
  const addStudent=useCallback((s:Student)=>enqueue(()=>saveStudent(s)),[enqueue,saveStudent]);
  const updateStudent=useCallback((change:(s:Student)=>Student)=>enqueue(async()=>{if(studentRef.current)await saveStudent(change(studentRef.current));}),[enqueue,saveStudent]);
  const deleteStudent=useCallback((id:string)=>enqueue(async()=>{
    const i=indexRef.current;
    await saveIndex({...i,roster:i.roster.filter(r=>r.id!==id),soloId:i.soloId===id?null:i.soloId});
    await removeKey(studentKey(owner.current,id));await removeKey(activeKey(owner.current,id));
    if(studentRef.current?.id===id){studentRef.current=null;setStudent(null);setActive(null);}
  }),[enqueue,saveIndex]);
  /** O treino em andamento aparece na hora e é gravado a cada toque. */
  const updateActive=useCallback((next:ActiveSession|null)=>{
    const id=studentRef.current?.id;if(!id)return;
    setActive(next);
    enqueue(()=>next?writeJson(activeKey(owner.current,id),next):removeKey(activeKey(owner.current,id))).then(()=>setSaveFailed(false),()=>setSaveFailed(true));
  },[enqueue]);

  return useMemo(()=>({owner:uid,restore,retry,sync,releaseAccount,index,student,active,loaded:ready,failure,saveFailed,openStudent,setMode,addStudent,updateStudent,deleteStudent,updateActive}),[uid,restore,retry,sync,releaseAccount,index,student,active,ready,failure,saveFailed,openStudent,setMode,addStudent,updateStudent,deleteStudent,updateActive]);
}
const Context=createContext<ReturnType<typeof useStoreValue>|null>(null);
export function StoreProvider({children}:{children:React.ReactNode}){return <Context.Provider value={useStoreValue()}>{children}</Context.Provider>;}
export function useStore(){const v=useContext(Context);if(!v)throw new Error('StoreProvider ausente');return v;}
