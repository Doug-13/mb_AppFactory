import React,{useState} from 'react';
import {Button,Card,Field,Page,Txt,errorText,useDialog} from '../ui';
import {useNav} from '../nav';
import {useStore} from '../store';
import {AppearanceCard,RemindersCard,StepsCard} from './Preferences';

export function Settings(){
  const {index,setMode}=useStore();const {back,reset}=useNav();const show=useDialog();const [name,setName]=useState(index.ownerName);
  const coach=index.mode==='coach';
  const change=(mode:'solo'|'coach',owner:string,after:()=>void)=>setMode(mode,owner).then(after).catch(e=>show({title:'Não foi possível salvar',text:errorText(e)}));
  return <Page title="Ajustes" onBack={back}>
    <AppearanceCard/>
    <RemindersCard/>
    {!coach&&<StepsCard/>}
    {coach&&<Card><Field label="Nome do professor ou da academia" value={name} maxLength={80} onChangeText={setName}/><Button title="Salvar nome" kind="secondary" disabled={!name.trim()||name.trim()===index.ownerName} onPress={()=>void change('coach',name,back)}/></Card>}
    <Card><Txt v="heading">{coach?'Usar só para o meu treino':'Usar como professor ou academia'}</Txt>
      <Txt muted>{coach?'A lista de alunos fica guardada e volta quando você trocar de novo.':'Você passa a ter uma lista de alunos neste aparelho. Seu treino continua nela.'}</Txt>
      <Button title={coach?'Trocar para aluno':'Trocar para professor'} kind="secondary" icon="swap-horizontal" onPress={()=>void change(coach?'solo':'coach',index.ownerName,reset)}/></Card>
    <Card><Txt v="heading">Onde ficam os dados</Txt><Txt muted>Cadastros, medidas e treinos ficam neste aparelho e o app funciona sem internet. Eles só saem daqui quando você envia um código. Desinstalar o app pode apagar tudo.</Txt></Card>
    <Txt v="small" muted>Os modelos de treino são sugestões. Antes de começar, converse com um profissional de educação física.</Txt>
  </Page>;
}
