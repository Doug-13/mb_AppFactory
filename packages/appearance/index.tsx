import React,{createContext,useCallback,useContext,useEffect,useMemo,useState} from 'react';
import {Appearance,StatusBar,useColorScheme} from 'react-native';
import {readJson,writeJson} from '@appfactory/database';

/** system acompanha o aparelho; light e dark valem só para este app. */
export type Preference='system'|'light'|'dark';
export const PREFERENCES:{id:Preference;label:string}[]=[{id:'system',label:'Do aparelho'},{id:'light',label:'Claro'},{id:'dark',label:'Escuro'}];
type Value={preference:Preference;scheme:'light'|'dark';setPreference:(p:Preference)=>Promise<void>};
const KEY='appfactory:appearance:v1';
const Context=createContext<Value|null>(null);

/** Aplica também nas partes nativas (teclado, janelas do sistema). A web não oferece essa função. */
const applyNative=(p:Preference)=>{if(typeof Appearance.setColorScheme==='function')Appearance.setColorScheme(p==='system'?null:p);};

export function AppearanceProvider({children}:{children:React.ReactNode}){
  const system=useColorScheme();
  const [preference,setValue]=useState<Preference|null>(null);
  useEffect(()=>{let alive=true;
    readJson<Preference>(KEY,'system').catch(():Preference=>'system').then(p=>{if(!alive)return;const known=PREFERENCES.some(x=>x.id===p)?p:'system';if(known!=='system')applyNative(known);setValue(known);});
    return()=>{alive=false;};
  },[]);
  const setPreference=useCallback(async(p:Preference)=>{await writeJson(KEY,p);applyNative(p);setValue(p);},[]);
  const scheme=(preference===null||preference==='system'?system:preference)==='dark'?'dark':'light';
  const value=useMemo(()=>({preference:preference??'system',scheme,setPreference}) as Value,[preference,scheme,setPreference]);
  // Espera a escolha salva para não piscar no tema errado ao abrir.
  if(preference===null)return null;
  return <Context.Provider value={value}><StatusBar barStyle={scheme==='dark'?'light-content':'dark-content'}/>{children}</Context.Provider>;
}
export function useAppearance(){const v=useContext(Context);if(!v)throw new Error('AppearanceProvider ausente');return v;}
