import React from 'react';
import {Linking,Pressable} from 'react-native';
import {authorize} from '@appfactory/training/consent';
import {Button,Card,Page,Txt,errorText,useDialog} from './ui';
import {useStore} from './store';
import links from '../privacy.json';

export const MIN_AGE=links.minAge;
export function usePolicy(){
  const show=useDialog();
  return ()=>{Linking.openURL(links.policy).catch(()=>show({title:'Não foi possível abrir',text:'A política está em '+links.policy}));};
}
export function PolicyLink(){
  const open=usePolicy();
  return <Pressable accessibilityRole="link" onPress={open} style={({pressed})=>({minHeight:48,justifyContent:'center',alignSelf:'flex-start',opacity:pressed?.6:1})}><Txt v="small" style={{fontWeight:'700',textDecorationLine:'underline'}}>Política de Privacidade</Txt></Pressable>;
}

/** Quem autoriza guardar as medidas deste cadastro: a própria pessoa ou o professor, em nome do aluno. */
export function useConsent(){
  const {index,student,updateStudent}=useStore();
  const by=index.mode==='coach'&&student?.id!==index.soloId?'coach' as const:'self' as const;
  return {by,allow:()=>updateStudent(s=>authorize(s,by))};
}
export function ConsentText({by,name}:{by:'self'|'coach';name?:string}){
  const coach=by==='coach';
  return <>
    <Txt>{coach?`Peso, gordura corporal e circunferências podem revelar a saúde de uma pessoa. Antes de registrar, explique para ${name||'o aluno'} o que será guardado e peça a autorização.`:'Peso, gordura corporal e circunferências podem revelar informações sobre sua saúde. Por isso, o app só guarda esses dados se você autorizar.'}</Txt>
    <Card>
      <Txt v="strong">Para que servem</Txt><Txt muted>Mostrar a evolução do corpo e estimar calorias.</Txt>
      <Txt v="strong">Onde ficam</Txt><Txt muted>Neste aparelho. Se você usar uma conta, ficam também nela, em nosso servidor.</Txt>
      <Txt v="strong">Quem vê</Txt><Txt muted>{coach?'Você, e quem receber o treino ou a evolução por mensagem.':'Só você. Um professor ou uma academia vê apenas se você enviar ou autorizar.'} Não são usados em anúncios.</Txt>
    </Card>
    <Txt muted>{coach?'O aluno pode mudar de ideia quando quiser. Em Medidas, você apaga tudo e retira a autorização. O resto do cadastro continua funcionando.':'Você pode mudar de ideia quando quiser. Em Medidas, dá para apagar tudo e retirar a autorização. O resto do app funciona sem isso.'}</Txt>
  </>;
}
/** Aparece no lugar do formulário enquanto não há autorização. */
export function ConsentPage({onBack}:{onBack:()=>void}){
  const {student}=useStore();const {by,allow}=useConsent();const show=useDialog();const coach=by==='coach';
  return <Page title={coach?'Autorização do aluno':'Guardar suas medidas?'} subtitle={coach?student?.name:undefined} onBack={onBack} footer={<>
    <Button title={coach?'O aluno autorizou':'Autorizo guardar minhas medidas'} onPress={()=>{allow().catch(e=>show({title:'Não foi possível salvar',text:errorText(e)}));}}/>
    <Button title="Agora não" kind="secondary" onPress={onBack}/>
  </>}><ConsentText by={by} name={student?.name}/><PolicyLink/></Page>;
}
