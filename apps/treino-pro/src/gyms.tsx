import {useCallback,useEffect,useRef,useState} from 'react';
import {useAccount} from '@appfactory/account';
import {gymErrorText} from '@appfactory/training/gym';

export type TrainingGym={id:string;name:string;city:string;workouts:boolean;measures:boolean;/** Quem pode ver o que o aluno compartilha. */team:string[]};
export type WorkingGym={id:string;name:string;city:string;role:'owner'|'coach'|'pending';requests:number};
export type MyGyms={training:TrainingGym[];working:WorkingGym[]};
export type GymStudentRow={user:string;name:string;workouts:boolean;measures:boolean;last:number|null;month:number};
export type GymPanelData={id:string;name:string;city:string;code:string;role:'owner'|'coach';owner:string;staff:{user:string;name:string;approved:boolean}[];students:GymStudentRow[]};

/** Chama uma função do banco. Os nomes dos parâmetros são os de supabase/migrations/*_academias.sql, sem o "p_". */
export function useGymCall(){
  const {client}=useAccount();
  return useCallback(async<T,>(fn:string,args:Record<string,unknown>={}):Promise<T>=>{
    if(!client)throw new Error('gym_denied');
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),20000);
    try{
      const {data,error}=await client.rpc(fn,Object.fromEntries(Object.entries(args).map(([k,v])=>['p_'+k,v]))).abortSignal(abort.signal);
      if(error)throw error;
      return data as T;
    }finally{clearTimeout(timer);}
  },[client]);
}
/** Nada daqui fica guardado no aparelho: o que o aluno deixou de compartilhar some na próxima leitura. */
export function useGymData<T>(fn:string,args:Record<string,unknown>={}){
  const call=useGymCall();const {status}=useAccount();
  const [data,setData]=useState<T|null>(null);const [error,setError]=useState('');
  const key=JSON.stringify(args),turn=useRef(0);
  const reload=useCallback(async()=>{
    const mine=++turn.current;setError('');
    try{const next=await call<T>(fn,JSON.parse(key));if(mine===turn.current)setData(next);}
    catch(e){if(mine===turn.current){setData(null);setError(gymErrorText(e));}}
  },[call,fn,key]);
  useEffect(()=>{if(status==='signedIn')void reload();return()=>{turn.current++;};},[status,reload]);
  return {data,error,reload};
}
