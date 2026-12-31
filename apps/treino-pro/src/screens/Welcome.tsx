import React,{useState} from 'react';
import {View} from 'react-native';
import {Button,Card,Field,Icon,Page,Plate,Txt,errorText,useDialog} from '../ui';
import {useStore} from '../store';
import type {Mode} from '../store';
import {useTheme} from '../theme';

const OPTIONS=[
  {mode:'solo' as Mode,icon:'person' as const,title:'Vou treinar',text:'Monte seus treinos ou receba os do seu professor.'},
  {mode:'coach' as Mode,icon:'people' as const,title:'Sou professor ou academia',text:'Cadastre alunos, registre medidas e monte os treinos.'},
];
export function Welcome(){
  const {setMode}=useStore();const show=useDialog();const t=useTheme();
  const [mode,pick]=useState<Mode|null>(null);const [name,setName]=useState('');const [busy,setBusy]=useState(false);
  async function start(){if(!mode||busy)return;setBusy(true);try{await setMode(mode,name);}catch(e){show({title:'Não foi possível salvar',text:errorText(e)});setBusy(false);}}
  if(mode)return <Page onBack={()=>pick(null)} footer={<Button title="Começar" disabled={!name.trim()||busy} onPress={()=>void start()}/>}>
    <Txt v="title">{mode==='solo'?'Como você se chama?':'Quem vai montar os treinos?'}</Txt>
    <Field label={mode==='solo'?'Seu nome':'Seu nome ou o da academia'} value={name} onChangeText={setName} maxLength={80} autoFocus autoCapitalize="words" returnKeyType="done" onSubmitEditing={()=>{if(name.trim())void start();}}/>
    <Txt muted>Não precisa de conta nem de internet. Os dados ficam só neste aparelho.</Txt>
  </Page>;
  return <Page>
    <View style={{flexDirection:'row',alignItems:'center',marginTop:24}} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <View style={{width:26,height:12,backgroundColor:t.muted,borderRadius:3}}/>
      <Plate letter="A" size={104}/><View style={{width:14,height:12,backgroundColor:t.muted}}/><Plate letter="B" size={104}/>
      <View style={{flex:1,height:12,backgroundColor:t.muted,marginRight:-20}}/>
    </View>
    <Txt v="title" style={{fontSize:48,lineHeight:48,marginTop:16}}>Sua ficha de treino, agora no celular</Txt>
    <Txt muted>O app sabe qual é o treino do dia, lembra das suas cargas e mostra sua evolução.</Txt>
    <View style={{gap:12,marginTop:8}}>
      {OPTIONS.map(o=><Card key={o.mode} label={o.title} onPress={()=>pick(o.mode)} style={{flexDirection:'row',alignItems:'center',gap:16}}>
        <Icon name={o.icon} size={28}/><View style={{flex:1,gap:2}}><Txt v="strong">{o.title}</Txt><Txt v="small" muted>{o.text}</Txt></View><Icon name="chevron-forward" color={t.muted}/>
      </Card>)}
    </View>
  </Page>;
}
