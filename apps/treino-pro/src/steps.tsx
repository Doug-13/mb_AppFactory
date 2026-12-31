import React,{createContext,useCallback,useContext,useEffect,useMemo,useRef,useState} from 'react';
import {AppState} from 'react-native';
import {readJson,writeJson} from '@appfactory/database';
import {granted,readDays,request,status} from '@appfactory/steps';
import type {Status} from '@appfactory/steps';
import {mergeSteps} from '@appfactory/training/steps';
import {useStore} from './store';

/** Quem ligou a contagem neste aparelho. É por aluno, para os passos de uma pessoa nunca irem para outra. */
type Choice=Record<string,boolean>;
const KEY='treino-pro:v1:steps';
/** O Health Connect entrega até 30 dias antes da permissão. */
const DAYS=30;
type Value={status:Status|null;on:boolean;/** Ligado aqui, mas sem permissão no Health Connect. */blocked:boolean;failed:boolean;connect:()=>Promise<boolean>;disconnect:()=>Promise<void>;refresh:()=>void};
const Context=createContext<Value|null>(null);
export function StepsProvider({children}:{children:React.ReactNode}){
  const {index,student,updateStudent}=useStore();
  const id=index.mode==='solo'?student?.id??null:null;
  const [support,setSupport]=useState<Status|null>(null);const [choice,setChoice]=useState<Choice>({});
  const [blocked,setBlocked]=useState(false);const [failed,setFailed]=useState(false);
  const steps=useRef(student?.steps);steps.current=student?.steps;
  const on=!!id&&!!choice[id];
  useEffect(()=>{let alive=true;
    readJson<Choice>(KEY,{}).then(c=>{if(alive)setChoice(c);}).catch(()=>{});
    const check=()=>void status().then(s=>{if(alive)setSupport(s);});
    check();const sub=AppState.addEventListener('change',s=>{if(s==='active')check();});
    return()=>{alive=false;sub.remove();};
  },[]);
  const read=useCallback(async(who:string)=>{
    try{
      if(!await granted()){setBlocked(true);return;}
      setBlocked(false);
      const days=await readDays(DAYS);
      if(mergeSteps(steps.current,days)!==steps.current)await updateStudent(s=>s.id===who?{...s,steps:mergeSteps(s.steps,days)}:s);
      setFailed(false);
    }catch{setFailed(true);}
  },[updateStudent]);
  const refresh=useCallback(()=>{if(on&&id&&support==='ready')void read(id);},[on,id,support,read]);
  useEffect(()=>{refresh();const sub=AppState.addEventListener('change',s=>{if(s==='active')refresh();});return()=>sub.remove();},[refresh]);
  const save=useCallback(async(who:string,value:boolean)=>{const next={...await readJson<Choice>(KEY,{}),[who]:value};await writeJson(KEY,next);setChoice(next);},[]);
  const connect=useCallback(async()=>{if(!id||!(await granted()||await request()))return false;setBlocked(false);await save(id,true);return true;},[id,save]);
  const disconnect=useCallback(async()=>{if(id)await save(id,false);setBlocked(false);setFailed(false);},[id,save]);
  const value=useMemo(()=>({status:support,on,blocked:on&&blocked,failed,connect,disconnect,refresh}),[support,on,blocked,failed,connect,disconnect,refresh]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useSteps(){const v=useContext(Context);if(!v)throw new Error('StepsProvider ausente');return v;}
