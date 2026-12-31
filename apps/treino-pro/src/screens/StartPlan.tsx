import React,{useState} from 'react';
import {View} from 'react-native';
import {newId,templateAB} from '@appfactory/training';
import {Button,Empty,errorText,useDialog} from '../ui';
import {useNav} from '../nav';
import {useStore} from '../store';
import {ReceiveSheet} from './Exchange';

/** Primeiro contato de um aluno sem treino montado. */
export function StartPlan({onReady}:{onReady:()=>void}){
  const {index,updateStudent}=useStore();const {push}=useNav();const show=useDialog();const [receive,setReceive]=useState(false);
  const coach=index.mode==='coach';
  const create=async(blank:boolean)=>{try{
    await updateStudent(s=>({...s,workouts:blank?[{id:newId(),name:'Treino A',exercises:[]}]:templateAB()}));
    if(blank)push({name:'workout',index:0});onReady();
  }catch(e){show({title:'Não foi possível salvar',text:errorText(e)});}};
  return <View style={{gap:12}}>
    <Empty icon="barbell-outline" title={coach?'Monte o treino deste aluno':'Monte sua ficha'} text={coach?'Comece do modelo A e B e ajuste exercícios, séries e cargas, ou monte do zero.':'Receba o treino do seu professor, use o modelo A e B ou monte do seu jeito.'}/>
    {!coach&&<Button title="Receber do meu professor" icon="download-outline" onPress={()=>setReceive(true)}/>}
    <Button title="Usar o modelo A e B" kind={coach?'primary':'secondary'} icon="copy-outline" onPress={()=>void create(false)}/>
    <Button title="Montar do zero" kind="secondary" icon="add" onPress={()=>void create(true)}/>
    {receive&&<ReceiveSheet onClose={()=>setReceive(false)}/>}
  </View>;
}
