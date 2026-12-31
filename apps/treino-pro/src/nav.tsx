import React,{createContext,useCallback,useContext,useEffect,useMemo,useRef,useState} from 'react';
import {BackHandler} from 'react-native';

export type Route={name:'student'}|{name:'profile';create?:boolean}|{name:'workout';index:number}|{name:'session'}|{name:'done';sessionId:string;fresh?:boolean}|{name:'measure'}|{name:'settings'}|{name:'reminders'}|{name:'tips'}|{name:'activity';id?:string;saved?:boolean}|{name:'year'}|{name:'steps'}|{name:'post';source:{session:string}|{activity:string}|{year:number}}|{name:'gyms'}|{name:'gym';id:string}|{name:'gymStudent';gym:string;user:string};
type Nav={route:Route|null;push:(r:Route)=>void;replace:(r:Route)=>void;back:()=>void;reset:()=>void;leave:()=>void;setGuard:(g:(()=>boolean)|null)=>void};
const Context=createContext<Nav|null>(null);
export function NavProvider({children}:{children:React.ReactNode}){
  const [stack,setStack]=useState<Route[]>([]);
  const guard=useRef<(()=>boolean)|null>(null);
  const leave=useCallback(()=>{guard.current=null;setStack(s=>s.slice(0,-1));},[]);
  const back=useCallback(()=>{if(guard.current&&!guard.current())return;leave();},[leave]);
  useEffect(()=>{const sub=BackHandler.addEventListener('hardwareBackPress',()=>{if(!stack.length)return false;back();return true;});return()=>sub.remove();},[stack.length,back]);
  const value=useMemo<Nav>(()=>({route:stack[stack.length-1]??null,push:r=>setStack(s=>[...s,r]),replace:r=>{guard.current=null;setStack(s=>[...s.slice(0,-1),r]);},back,leave,reset:()=>{guard.current=null;setStack([]);},setGuard:g=>{guard.current=g;}}),[stack,back,leave]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useNav(){const v=useContext(Context);if(!v)throw new Error('NavProvider ausente');return v;}
/** Pede confirmação antes de sair (botão da tela ou do Android) enquanto houver algo não salvo. */
export function useLeaveGuard(dirty:boolean,ask:()=>void){
  const {setGuard}=useNav();const askRef=useRef(ask);askRef.current=ask;
  useEffect(()=>{setGuard(dirty?()=>{askRef.current();return false;}:null);return()=>setGuard(null);},[dirty,setGuard]);
}
