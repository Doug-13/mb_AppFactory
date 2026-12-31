import React,{createContext,useCallback,useContext,useEffect,useMemo,useState} from 'react';
import {AppState} from 'react-native';
import {readJson,writeJson} from '@appfactory/database';
import {configure,ensureChannels,permission,requestPermission,sync} from '@appfactory/reminders';
import type {Permission} from '@appfactory/reminders';
import {letterOf,measureReminder,nextWorkoutIndex,trainingReminders} from '@appfactory/training';
import {plural} from './format';
import {useStore} from './store';

/** days: 0 = segunda. time: minutos desde a meia-noite. measures: intervalo em dias, 0 = desligado. */
export type ReminderSettings={days:number[];time:number;measures:number;rest:boolean;asked:boolean};
const KEY='treino-pro:v1:reminders';
const initial:ReminderSettings={days:[],time:18*60,measures:0,rest:true,asked:false};
const REST='descanso',CHANNELS=[{group:'treino',name:'Dias de treino'},{group:'medidas',name:'Medidas'},{group:REST,name:'Fim do descanso',urgent:true}];

/** Com a tela do treino aberta, o próprio app avisa o fim do descanso. */
export const restScreen={open:false};
configure(group=>group!==REST||!restScreen.open);
const quiet=(p:Promise<unknown>)=>void p.catch(()=>{});

type Value={settings:ReminderSettings|null;permission:Permission;change:(patch:Partial<ReminderSettings>)=>Promise<void>;scheduleRest:(rest:{endsAt:number;name:string}|null)=>void};
const Context=createContext<Value|null>(null);
export function RemindersProvider({children}:{children:React.ReactNode}){
  const {index,student,loaded}=useStore();
  const [settings,setSettings]=useState<ReminderSettings|null>(null);
  const [allowed,setAllowed]=useState<Permission>('ask');
  const [wakes,setWakes]=useState(0);
  useEffect(()=>{let alive=true;
    readJson<ReminderSettings>(KEY,initial).catch(()=>initial).then(s=>{if(alive)setSettings({...initial,...s});});
    quiet(ensureChannels(CHANNELS));
    const check=()=>quiet(permission().then(p=>{if(alive){setAllowed(p);setWakes(n=>n+1);}}));
    check();const sub=AppState.addEventListener('change',s=>{if(s==='active')check();});
    return()=>{alive=false;sub.remove();};
  },[]);
  const solo=index.mode==='solo'?student:null;
  // Refaz a agenda quando muda a escolha, o próximo treino, as medidas ou ao voltar para o app.
  useEffect(()=>{
    if(!loaded||!settings)return;
    const next=solo?nextWorkoutIndex(solo):-1,workout=solo?.workouts[next];
    quiet(sync('treino',solo&&workout?trainingReminders(settings,solo.sessions).map(at=>({id:String(at),at,title:'Hoje é dia de treino',body:`Treino ${letterOf(next)}: ${workout.name}. ${plural(workout.exercises.length,'exercício','exercícios')}.`})):[]));
    const at=solo?measureReminder(settings.measures,solo.measures,settings.time):null;
    quiet(sync('medidas',at?[{id:'proxima',at,title:'Hora de refazer as medidas',body:'Compare com a última vez e veja sua evolução.'}]:[]));
  },[loaded,settings,solo,allowed,wakes]);
  const change=useCallback(async(patch:Partial<ReminderSettings>)=>{
    const next={...(settings??initial),...patch,asked:true};
    await writeJson(KEY,next);setSettings(next);
    if((patch.days?.length||patch.measures||patch.rest)&&allowed==='ask')setAllowed(await requestPermission(CHANNELS));
  },[settings,allowed]);
  const rest=settings?.rest??false;
  const scheduleRest=useCallback((r:{endsAt:number;name:string}|null)=>quiet(sync(REST,r&&rest?[{id:'atual',at:r.endsAt,title:'Descanso terminado',body:`Volte para ${r.name}.`}]:[])),[rest]);
  const value=useMemo(()=>({settings,permission:allowed,change,scheduleRest}),[settings,allowed,change,scheduleRest]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useReminders(){const v=useContext(Context);if(!v)throw new Error('RemindersProvider ausente');return v;}
