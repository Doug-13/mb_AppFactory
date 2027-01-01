import React,{useState} from 'react';
import {Share} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import {applyPlan,applyProgress,decodeCode} from '@appfactory/training';
import {authorize,hasConsent,withoutMeasures} from '@appfactory/training/consent';
import type {PlanPayload,ProgressPayload} from '@appfactory/training';
import {Button,Field,Sheet,Txt,errorText,useDialog} from '../ui';
import {useStore} from '../store';
import {plural} from '../format';
import {ConsentText,PolicyLink,useConsent} from '../Privacy';

/** Mostra a mensagem com o código e deixa enviar por qualquer app. */
export function SendSheet({title,intro,message,onClose}:{title:string;intro:string;message:string;onClose:()=>void}){
  const [copied,setCopied]=useState(false);const [error,setError]=useState('');
  return <Sheet title={title} onClose={onClose} footer={<>
    <Button title="Enviar por WhatsApp ou outro app" icon="share-social-outline" onPress={()=>{Share.share({message}).catch(()=>setError('Não foi possível abrir o envio. Use Copiar mensagem.'));}}/>
    <Button title={copied?'Mensagem copiada':'Copiar mensagem'} kind="secondary" icon={copied?'checkmark':'copy-outline'} onPress={()=>{Clipboard.setStringAsync(message).then(()=>setCopied(true)).catch(()=>setError('Não foi possível copiar. Use o botão de envio.'));}}/>
  </>}><Txt>{intro}</Txt>{error!==''&&<Txt v="strong">{error}</Txt>}<Txt v="small" muted lines={8}>{message}</Txt></Sheet>;
}
/** Aluno recebe treino do professor; professor recebe a evolução do aluno. */
export function ReceiveSheet({onClose,onPlan}:{onClose:()=>void;onPlan?:(plan:PlanPayload)=>void}){
  const {index,student,updateStudent}=useStore();const show=useDialog();
  const [text,setText]=useState('');const [error,setError]=useState('');
  const coach=index.mode==='coach';const {by}=useConsent();
  /** Código com medidas à espera da autorização. */
  const [ask,setAsk]=useState<PlanPayload|ProgressPayload|null>(null);
  const save=(job:Promise<void>,title:string,body:string)=>job.then(()=>{onClose();show({title,text:body});}).catch(e=>setError(errorText(e)));
  /** Sem autorização, as medidas do código ficam de fora. */
  function receive(answer?:boolean){
    try{
      let data=decodeCode(text);
      if(data.measures.length&&!hasConsent(student)&&answer===undefined&&(onPlan?data.kind==='plan':student&&data.kind===(coach?'progress':'plan'))){
        if(student&&data.kind==='progress')applyProgress(student,data);
        setAsk(data);return;
      }
      if(answer===false)data=withoutMeasures(data);
      const keep=<T extends typeof student>(s:T):T=>answer&&s?authorize(s,by) as T:s;
      if(onPlan&&data.kind==='plan'){onPlan(data);onClose();return;}
      if(!student){if(data.kind==='progress')throw new Error('Este código traz a evolução de um aluno. Peça ao seu professor o código do treino.');return;}
      if(data.kind==='progress'){
        if(!coach)throw new Error('Este código traz a evolução de um aluno. Peça ao seu professor o código do treino.');
        const {added}=applyProgress(student,data);
        if(!added){onClose();show({title:'Tudo em dia',text:'Os treinos e medidas deste código já estavam aqui.'});return;}
        void save(updateStudent(s=>applyProgress(keep(s),data).student),'Evolução recebida',plural(added,'registro novo','registros novos')+' no histórico.');
      }else{
        if(coach)throw new Error('Este código traz um treino, para o app do aluno. Aqui você recebe a evolução que o aluno envia.');
        void save(updateStudent(s=>applyPlan(keep(s),data)),'Treino recebido',plural(data.workouts.length,'treino pronto','treinos prontos')+' para usar. Seu histórico continua o mesmo.');
      }
    }catch(e){setAsk(null);setError(errorText(e));}
  }
  if(ask)return <Sheet title={by==='coach'?'Autorização do aluno':'Guardar suas medidas?'} onClose={onClose} footer={<>
    <Button title={by==='coach'?'O aluno autorizou':'Autorizo guardar minhas medidas'} onPress={()=>receive(true)}/>
    <Button title="Receber sem as medidas" kind="secondary" onPress={()=>receive(false)}/>
  </>}><Txt>O código também traz {plural(ask.measures.length,'registro de medidas','registros de medidas')}.</Txt><ConsentText by={by} name={student?.name}/>{error!==''&&<Txt v="strong">{error}</Txt>}<PolicyLink/></Sheet>;
  return <Sheet title={coach?'Receber evolução':'Receber treino'} onClose={onClose} footer={<Button title={coach?'Receber evolução':'Receber treino'} disabled={!text.trim()} onPress={()=>receive()}/>}>
    <Txt>{coach?'Peça ao aluno para abrir Evolução e tocar em Enviar ao professor. Copie a mensagem inteira e cole aqui.':'Copie a mensagem inteira que o professor enviou e cole aqui. O treino atual será trocado pelo novo e seu histórico fica guardado.'}</Txt>
    <Button title="Colar mensagem" kind="secondary" icon="clipboard-outline" onPress={()=>{Clipboard.getStringAsync().then(v=>{setText(v);setError(v?'':'A área de cópia está vazia.');}).catch(()=>setError('Toque no campo abaixo e cole a mensagem.'));}}/>
    <Field label="Mensagem recebida" multiline value={text} onChangeText={v=>{setText(v);setError('');}} error={error||undefined} autoCorrect={false} autoCapitalize="none" style={{maxHeight:140}}/>
  </Sheet>;
}
