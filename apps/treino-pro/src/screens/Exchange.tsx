import React,{useState} from 'react';
import {Share} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import {applyPlan,applyProgress,decodeCode} from '@appfactory/training';
import type {PlanPayload} from '@appfactory/training';
import {Button,Field,Sheet,Txt,errorText,useDialog} from '../ui';
import {useStore} from '../store';
import {plural} from '../format';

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
  const coach=index.mode==='coach';
  const save=(job:Promise<void>,title:string,body:string)=>job.then(()=>{onClose();show({title,text:body});}).catch(e=>setError(errorText(e)));
  function receive(){
    try{
      const data=decodeCode(text);
      if(onPlan&&data.kind==='plan'){onPlan(data);onClose();return;}
      if(!student){if(data.kind==='progress')throw new Error('Este código traz a evolução de um aluno. Peça ao seu professor o código do treino.');return;}
      if(data.kind==='progress'){
        if(!coach)throw new Error('Este código traz a evolução de um aluno. Peça ao seu professor o código do treino.');
        const {added}=applyProgress(student,data);
        if(!added){onClose();show({title:'Tudo em dia',text:'Os treinos e medidas deste código já estavam aqui.'});return;}
        void save(updateStudent(s=>applyProgress(s,data).student),'Evolução recebida',plural(added,'registro novo','registros novos')+' de treino e medidas.');
      }else{
        if(coach)throw new Error('Este código traz um treino, para o app do aluno. Aqui você recebe a evolução que o aluno envia.');
        void save(updateStudent(s=>applyPlan(s,data)),'Treino recebido',plural(data.workouts.length,'treino pronto','treinos prontos')+' para usar. Seu histórico continua o mesmo.');
      }
    }catch(e){setError(errorText(e));}
  }
  return <Sheet title={coach?'Receber evolução':'Receber treino'} onClose={onClose} footer={<Button title={coach?'Receber evolução':'Receber treino'} disabled={!text.trim()} onPress={receive}/>}>
    <Txt>{coach?'Peça ao aluno para abrir Evolução e tocar em Enviar ao professor. Copie a mensagem inteira e cole aqui.':'Copie a mensagem inteira que o professor enviou e cole aqui. O treino atual será trocado pelo novo e seu histórico fica guardado.'}</Txt>
    <Button title="Colar mensagem" kind="secondary" icon="clipboard-outline" onPress={()=>{Clipboard.getStringAsync().then(v=>{setText(v);setError(v?'':'A área de cópia está vazia.');}).catch(()=>setError('Toque no campo abaixo e cole a mensagem.'));}}/>
    <Field label="Mensagem recebida" multiline value={text} onChangeText={v=>{setText(v);setError('');}} error={error||undefined} autoCorrect={false} autoCapitalize="none" style={{maxHeight:140}}/>
  </Sheet>;
}
