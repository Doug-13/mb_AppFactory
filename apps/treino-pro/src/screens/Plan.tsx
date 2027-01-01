import React,{useState} from 'react';
import {View} from 'react-native';
import {MAX_WORKOUTS,encodePlan,letterOf,newId} from '@appfactory/training';
import {Button,Card,Plate,Txt,errorText,useDialog} from '../ui';
import {AdBanner} from '../Ads';
import {useNav} from '../nav';
import {useStore} from '../store';
import {plural} from '../format';
import {StartPlan} from './StartPlan';
import {BodyFigure} from '../Figure';
import {ReceiveSheet,SendSheet} from './Exchange';

export function Plan(){
  const {index,student,updateStudent}=useStore();const {push}=useNav();const show=useDialog();
  const [message,setMessage]=useState('');const [receive,setReceive]=useState(false);
  if(!student)return null;
  const coach=index.mode==='coach',n=student.workouts.length;
  if(!n)return <StartPlan onReady={()=>{}}/>;
  const add=async()=>{try{await updateStudent(s=>({...s,workouts:[...s.workouts,{id:newId(),name:'Treino '+letterOf(s.workouts.length),exercises:[]}]}));push({name:'workout',index:n});}catch(e){show({title:'Não foi possível salvar',text:errorText(e)});}};
  const send=()=>{try{setMessage(`Olá, ${student.name}! Seu treino está pronto.\n\nNo app TrainingUp, toque em Receber do meu professor (ou Treinos, Receber do professor) e cole esta mensagem inteira:\n\n${encodePlan(student)}`);}catch(e){show({title:'Ainda não dá para enviar',text:errorText(e)});}};
  return <>
    <Txt muted>{n>1?`A sequência é ${student.workouts.map((_,i)=>letterOf(i)).join(', ')} e recomeça. O app avança a cada treino concluído.`:'Adicione o treino B para o app alternar os dois.'}</Txt>
    {student.workouts.map((w,i)=>{const groups=[...new Set(w.exercises.map(e=>e.group))].join(', ');return <Card key={w.id} label={`Editar treino ${letterOf(i)}, ${w.name}`} onPress={()=>push({name:'workout',index:i})} style={{flexDirection:'row',alignItems:'center',gap:16}}>
      <Plate letter={letterOf(i)} size={56}/>
      <View style={{flex:1,gap:2}}><Txt v="heading" lines={2}>{w.name}</Txt><Txt v="small" muted lines={2}>{w.exercises.length?plural(w.exercises.length,'exercício','exercícios')+' · '+groups:'Sem exercícios ainda'}</Txt></View>
      {w.exercises.length>0&&<BodyFigure size={72} groups={[...new Set(w.exercises.map(e=>e.group))].join('|')}/>}
    </Card>;})}
    {n<MAX_WORKOUTS&&<Button title={'Adicionar treino '+letterOf(n)} kind="secondary" icon="add" onPress={()=>void add()}/>}
    {coach?<Button title="Enviar para o celular do aluno" icon="paper-plane-outline" onPress={send}/>:<Button title="Receber do professor" kind="secondary" icon="download-outline" onPress={()=>setReceive(true)}/>}
    {!coach&&<AdBanner/>}
    {message!==''&&<SendSheet title="Enviar treino" intro={`${student.name} recebe os treinos e as medidas. Suas observações particulares não são enviadas.`} message={message} onClose={()=>setMessage('')}/>}
    {receive&&<ReceiveSheet onClose={()=>setReceive(false)}/>}
  </>;
}
