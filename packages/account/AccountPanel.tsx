import React,{useState} from 'react';
import type {TextInputProps} from 'react-native';
import {Body,Button,Field} from '@appfactory/ui';
import {useAccount} from './index';
import {accountErrorText,isCode,isEmail,normalizeCode,normalizeEmail} from './logic';

/** Peças visuais. Um app com identidade própria passa as suas. */
export type AccountKit={
  Text:React.ComponentType<{children:React.ReactNode;muted?:boolean;strong?:boolean;error?:boolean}>;
  Button:React.ComponentType<{title:string;onPress:()=>void;kind?:'primary'|'secondary'|'danger';disabled?:boolean}>;
  Field:React.ComponentType<TextInputProps&{label:string}>;
};
const standard:AccountKit={
  Text:({children,muted,strong})=><Body muted={muted} strong={strong}>{children}</Body>,
  Button:({title,onPress,kind,disabled})=><Button title={title} onPress={onPress} disabled={disabled} secondary={kind==='secondary'} danger={kind==='danger'}/>,
  Field,
};

/** Entrar, sair e excluir a conta. Não mostra nada enquanto o login não estiver configurado. */
export function AccountPanel({kit=standard,intro,dataNote,deleteNote=dataNote,signOutNote,onDeleted}:{kit?:AccountKit;intro:string;dataNote:string;deleteNote?:string;/** Pede confirmação antes de sair, com este texto. */signOutNote?:string;onDeleted?:()=>Promise<void>}){
  const a=useAccount();
  const [step,setStep]=useState<'start'|'code'|'delete'|'leave'>('start');
  const [email,setEmail]=useState('');const [code,setCode]=useState('');
  const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [notice,setNotice]=useState('');
  const {Text,Button:Btn,Field:Input}=kit;
  if(!a.enabled||a.status==='loading')return null;

  async function run(job:()=>Promise<unknown>,after?:()=>void){
    if(busy)return;
    setBusy(true);setError('');setNotice('');
    try{await job();after?.();}catch(e){setError(accountErrorText(e));}
    setBusy(false);
  }
  const go=(next:typeof step)=>{setStep(next);setError('');setNotice('');};
  const failure=error?<Text error>{error}</Text>:null;

  if(a.status==='signedIn'){
    if(step==='delete')return <>
      <Text strong>Excluir sua conta?</Text>
      <Text muted>Ela vale para todos os nossos apps e será apagada em todos eles. Não dá para desfazer. {deleteNote}</Text>
      {failure}
      <Btn title={busy?'Excluindo...':'Excluir conta'} kind="danger" disabled={busy} onPress={()=>void run(()=>a.deleteAccount(onDeleted),()=>{setStep('start');setEmail('');setNotice('Sua conta foi excluída.');})}/>
      <Btn title="Manter conta" kind="secondary" disabled={busy} onPress={()=>go('start')}/>
    </>;
    const leave=()=>void run(a.signOut,()=>{setStep('start');setEmail('');});
    if(step==='leave')return <>
      <Text strong>Sair da conta?</Text>
      <Text muted>{signOutNote}</Text>
      {failure}
      <Btn title={busy?'Saindo...':'Sair'} disabled={busy} onPress={leave}/>
      <Btn title="Continuar conectado" kind="secondary" disabled={busy} onPress={()=>go('start')}/>
    </>;
    return <>
      <Text strong>{a.user?.name||a.user?.email||'Conta conectada'}</Text>
      {!!a.user?.name&&!!a.user.email&&<Text muted>{a.user.email}</Text>}
      <Text muted>{dataNote}</Text>
      {failure}
      <Btn title="Sair" kind="secondary" disabled={busy} onPress={()=>signOutNote?go('leave'):leave()}/>
      <Btn title="Excluir conta" kind="secondary" disabled={busy} onPress={()=>go('delete')}/>
    </>;
  }
  if(step==='code'){
    const confirm=()=>{if(isCode(code))void run(()=>a.confirmCode(email,code),()=>{setStep('start');setCode('');});};
    return <>
      <Text>Enviamos um código para {normalizeEmail(email)}. Se não chegar, veja a caixa de spam.</Text>
      <Input label="Código" value={code} onChangeText={t=>setCode(normalizeCode(t))} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" autoFocus returnKeyType="done" onSubmitEditing={confirm}/>
      {failure}{!!notice&&<Text muted>{notice}</Text>}
      <Btn title={busy?'Aguarde...':'Entrar'} disabled={busy||!isCode(code)} onPress={confirm}/>
      <Btn title="Enviar outro código" kind="secondary" disabled={busy} onPress={()=>void run(()=>a.sendCode(email),()=>{setCode('');setNotice('Enviamos outro código. Use só o mais recente.');})}/>
      <Btn title="Trocar e-mail" kind="secondary" disabled={busy} onPress={()=>{setCode('');go('start');}}/>
    </>;
  }
  const send=()=>{if(isEmail(email))void run(()=>a.sendCode(email),()=>{setCode('');setStep('code');});};
  return <>
    <Text muted>{intro}</Text>
    {!!notice&&<Text>{notice}</Text>}
    {a.google&&<Btn title="Continuar com Google" disabled={busy} onPress={()=>void run(a.signInWithGoogle)}/>}
    {a.email&&<>
      <Input label="E-mail" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" maxLength={254} returnKeyType="send" onSubmitEditing={send}/>
      <Btn title="Receber código por e-mail" kind={a.google?'secondary':'primary'} disabled={busy||!isEmail(email)} onPress={send}/>
    </>}
    {failure}
  </>;
}
