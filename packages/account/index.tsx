import React,{createContext,useContext,useEffect,useMemo,useState} from 'react';
import {AppState} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import {createClient} from '@supabase/supabase-js';
import type {SupabaseClient} from '@supabase/supabase-js';
import {accountConfig} from './config';
import type {AccountConfig} from './config';
import {normalizeCode,normalizeEmail,readRedirect,redirectUrl,storedUser,toUser} from './logic';
import type {AccountUser} from './logic';
import {prepareCrypto,storage} from './platform';

export {AccountPanel} from './AccountPanel';
export type {AccountKit} from './AccountPanel';
export {accountErrorText} from './logic';
export {recordRemote} from './remote';
export type {AccountUser} from './logic';
export type {AccountConfig} from './config';

const SESSION_KEY='appfactory-account';
export type Account={
  /** false enquanto o projeto Supabase não estiver configurado. O app deve esconder tudo sobre conta. */
  enabled:boolean;google:boolean;email:boolean;
  status:'loading'|'signedOut'|'signedIn';
  user:AccountUser|null;
  /** true se entrou, false se a pessoa desistiu. */
  signInWithGoogle:()=>Promise<boolean>;
  sendCode:(email:string)=>Promise<void>;
  confirmCode:(email:string,code:string)=>Promise<void>;
  signOut:()=>Promise<void>;
  /** onDeleted roda depois da exclusão no servidor e antes de sair. */
  deleteAccount:(onDeleted?:()=>Promise<void>)=>Promise<void>;
  /** Para gravar registros com recordRemote. null quando desligado. */
  client:SupabaseClient|null;
};
const off=async():Promise<never>=>{throw new Error('Login não configurado');};
const disabled:Account={enabled:false,google:false,email:false,status:'signedOut',user:null,signInWithGoogle:off,sendCode:off,confirmCode:off,signOut:off,deleteAccount:off,client:null};
const Context=createContext<Account>(disabled);
export const useAccount=()=>useContext(Context);

/** `scheme` é o mesmo do app.json e recebe a volta do login do Google. */
export function AccountProvider({scheme,config=accountConfig,children}:{scheme:string;config?:AccountConfig;children:React.ReactNode}){
  const enabled=!!(config.url&&config.key&&(config.google||config.email));
  const [client]=useState<SupabaseClient|null>(()=>{
    if(!enabled)return null;
    prepareCrypto();
    return createClient(config.url,config.key,{auth:{storage,storageKey:SESSION_KEY,flowType:'pkce',autoRefreshToken:true,persistSession:true,detectSessionInUrl:false}});
  });
  const [state,setState]=useState<{status:Account['status'];user:AccountUser|null}>({status:'loading',user:null});

  useEffect(()=>{
    if(!client)return;
    let alive=true;
    // Mostra a sessão guardada na hora. Sem internet, renovar uma sessão vencida pode demorar ou não terminar.
    storage.getItem(SESSION_KEY).catch(()=>null).then(raw=>{
      if(!alive)return;
      const user=storedUser(raw);
      setState(now=>now.status==='loading'?{status:user?'signedIn':'signedOut',user}:now);
    });
    // INITIAL_SESSION vazio também acontece sem internet. Quando a sessão acaba de verdade, chega SIGNED_OUT.
    const {data}=client.auth.onAuthStateChange((event,session)=>{
      if(!session&&event==='INITIAL_SESSION')return;
      const user=toUser(session?.user);
      setState({status:user?'signedIn':'signedOut',user});
    });
    const follow=(s:string)=>void(s==='active'?client.auth.startAutoRefresh():client.auth.stopAutoRefresh());
    follow(AppState.currentState);
    const sub=AppState.addEventListener('change',follow);
    return()=>{alive=false;data.subscription.unsubscribe();sub.remove();void client.auth.stopAutoRefresh();};
  },[client]);

  const value=useMemo<Account>(()=>{
    if(!client)return disabled;
    return {
      enabled:true,google:config.google,email:config.email,client,...state,
      signInWithGoogle:async()=>{
        const redirectTo=redirectUrl(scheme);
        const {data,error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo,skipBrowserRedirect:true,queryParams:{prompt:'select_account'}}});
        if(error)throw error;
        const result=await WebBrowser.openAuthSessionAsync(data.url,redirectTo);
        if(result.type!=='success')return false;
        const back=readRedirect(result.url);
        if(back.cancelled)return false;
        if(!back.code)throw new Error(back.error??'Login sem código');
        const done=await client.auth.exchangeCodeForSession(back.code);
        if(done.error)throw done.error;
        return true;
      },
      sendCode:async email=>{const {error}=await client.auth.signInWithOtp({email:normalizeEmail(email)});if(error)throw error;},
      confirmCode:async(email,code)=>{const {error}=await client.auth.verifyOtp({email:normalizeEmail(email),token:normalizeCode(code),type:'email'});if(error)throw error;},
      // Só neste aparelho: a conta continua aberta nos outros.
      signOut:async()=>{const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;},
      deleteAccount:async onDeleted=>{
        const {error}=await client.rpc('delete_my_account');
        if(error)throw error;
        await onDeleted?.();
        await client.auth.signOut({scope:'local'});
      },
    };
  },[client,config,scheme,state]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
