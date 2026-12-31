import React,{createContext,useCallback,useContext,useEffect,useMemo,useRef,useState} from 'react';
import {readJson,removeKey,writeJson} from '@appfactory/database';
import {emptyStudent,letterOf,nextWorkoutIndex} from '@appfactory/training';
import type {ActiveSession,Student} from '@appfactory/training';

/** solo: aluno independente. coach: professor ou academia, com vários alunos no mesmo aparelho. */
export type Mode='solo'|'coach';
export type RosterItem={id:string;name:string;goal:string;next:string|null;workouts:number;lastAt:number|null};
type Index={version:1;mode:Mode|null;ownerName:string;soloId:string|null;roster:RosterItem[]};
const INDEX='treino-pro:v1';
const studentKey=(id:string)=>INDEX+':student:'+id;
const activeKey=(id:string)=>INDEX+':active:'+id;
const initial:Index={version:1,mode:null,ownerName:'',soloId:null,roster:[]};

function summary(s:Student):RosterItem{
  const next=nextWorkoutIndex(s);
  return {id:s.id,name:s.name,goal:s.goal,next:next<0?null:letterOf(next),workouts:s.workouts.length,lastAt:s.sessions.reduce<number|null>((m,x)=>m===null||x.finishedAt>m?x.finishedAt:m,null)};
}

function useStoreValue(){
  const [index,setIndex]=useState<Index>(initial);
  const [student,setStudent]=useState<Student|null>(null);
  const [active,setActive]=useState<ActiveSession|null>(null);
  const [loaded,setLoaded]=useState(false);
  const [failure,setFailure]=useState('');
  const [saveFailed,setSaveFailed]=useState(false);
  const indexRef=useRef(initial);
  const studentRef=useRef<Student|null>(null);
  const queue=useRef<Promise<unknown>>(Promise.resolve());
  /** Uma gravação por vez, para que uma antiga nunca passe por cima de uma nova. */
  const enqueue=useCallback(<T,>(job:()=>Promise<T>):Promise<T>=>{const run=queue.current.then(job,job);queue.current=run.catch(()=>{});return run;},[]);

  const saveIndex=useCallback(async(next:Index)=>{await writeJson(INDEX,next);indexRef.current=next;setIndex(next);},[]);
  const saveStudent=useCallback(async(next:Student)=>{
    await writeJson(studentKey(next.id),next);
    if(studentRef.current?.id===next.id){studentRef.current=next;setStudent(next);}
    const item=summary(next),old=indexRef.current.roster;
    await saveIndex({...indexRef.current,roster:old.some(r=>r.id===next.id)?old.map(r=>r.id===next.id?item:r):[...old,item]});
  },[saveIndex]);

  const load=useCallback(async(id:string)=>{
    const s=await readJson<Student|null>(studentKey(id),null);
    if(!s)throw new Error('Não encontrei os dados deste aluno.');
    const a=await readJson<ActiveSession|null>(activeKey(id),null);
    studentRef.current=s;setStudent(s);
    // Se o app fechou logo após concluir, o treino já está no histórico.
    setActive(a&&!s.sessions.some(x=>x.id===a.id)?a:null);
  },[]);
  const openStudent=useCallback((id:string)=>enqueue(()=>load(id)),[enqueue,load]);

  useEffect(()=>{let alive=true;(async()=>{
    try{
      const i=await readJson<Index>(INDEX,initial);
      indexRef.current=i;setIndex(i);
      if(i.mode==='solo'&&i.soloId)await load(i.soloId);
    }catch(e){if(alive)setFailure(e instanceof Error?e.message:String(e));}
    if(alive)setLoaded(true);
  })();return()=>{alive=false;};},[load]);

  const setMode=useCallback((mode:Mode,ownerName:string,prepare?:(s:Student)=>Student)=>enqueue(async()=>{
    let next:Index={...indexRef.current,mode,ownerName:ownerName.trim()};
    if(mode==='solo'){
      if(!next.soloId){const blank=emptyStudent(next.ownerName),s=prepare?prepare(blank):blank;await writeJson(studentKey(s.id),s);next={...next,soloId:s.id,roster:[...next.roster,summary(s)]};}
      await load(next.soloId!);
    }
    await saveIndex(next);
  }),[enqueue,load,saveIndex]);
  const addStudent=useCallback((s:Student)=>enqueue(()=>saveStudent(s)),[enqueue,saveStudent]);
  const updateStudent=useCallback((change:(s:Student)=>Student)=>enqueue(async()=>{if(studentRef.current)await saveStudent(change(studentRef.current));}),[enqueue,saveStudent]);
  const deleteStudent=useCallback((id:string)=>enqueue(async()=>{
    const i=indexRef.current;
    await saveIndex({...i,roster:i.roster.filter(r=>r.id!==id),soloId:i.soloId===id?null:i.soloId});
    await removeKey(studentKey(id));await removeKey(activeKey(id));
    if(studentRef.current?.id===id){studentRef.current=null;setStudent(null);setActive(null);}
  }),[enqueue,saveIndex]);
  /** O treino em andamento aparece na hora e é gravado a cada toque. */
  const updateActive=useCallback((next:ActiveSession|null)=>{
    const id=studentRef.current?.id;if(!id)return;
    setActive(next);
    enqueue(()=>next?writeJson(activeKey(id),next):removeKey(activeKey(id))).then(()=>setSaveFailed(false),()=>setSaveFailed(true));
  },[enqueue]);

  return useMemo(()=>({index,student,active,loaded,failure,saveFailed,openStudent,setMode,addStudent,updateStudent,deleteStudent,updateActive}),[index,student,active,loaded,failure,saveFailed,openStudent,setMode,addStudent,updateStudent,deleteStudent,updateActive]);
}
const Context=createContext<ReturnType<typeof useStoreValue>|null>(null);
export function StoreProvider({children}:{children:React.ReactNode}){return <Context.Provider value={useStoreValue()}>{children}</Context.Provider>;}
export function useStore(){const v=useContext(Context);if(!v)throw new Error('StoreProvider ausente');return v;}
