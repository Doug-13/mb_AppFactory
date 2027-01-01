import React,{useState} from 'react';
import {AccountPanel,useAccount} from '@appfactory/account';
import {Button,Card,Field,Page,Txt,errorText,useDialog} from '../ui';
import {AdsSettings} from '../Ads';
import {usePolicy} from '../Privacy';
import {useNav} from '../nav';
import {useStore} from '../store';
import {accountKit} from '../accountKit';
import {AppearanceCard,RemindersCard,StepsCard} from './Preferences';
import {GymCard} from './Gyms';

const SYNC={off:'',waiting:'Salvando seu histórico na conta...',saved:'Seu histórico está salvo na conta.',failed:'Ainda há registros só neste aparelho. Eles serão enviados quando a internet voltar.'};

export function Settings(){
  const {index,setMode,sync,releaseAccount}=useStore();const {back,reset}=useNav();const account=useAccount();const show=useDialog();const [name,setName]=useState(index.ownerName);const policy=usePolicy();
  const coach=index.mode==='coach';
  const change=(mode:'solo'|'coach',owner:string,after:()=>void)=>setMode(mode,owner).then(after).catch(e=>show({title:'Não foi possível salvar',text:errorText(e)}));
  return <Page title="Ajustes" onBack={back}>
    <AppearanceCard/>
    <RemindersCard/>
    {!coach&&<StepsCard/>}
    <GymCard/>
    {coach&&<Card><Field label="Nome do professor ou da academia" value={name} maxLength={80} onChangeText={setName}/><Button title="Salvar nome" kind="secondary" disabled={!name.trim()||name.trim()===index.ownerName} onPress={()=>void change('coach',name,back)}/></Card>}
    <Card><Txt v="heading">{coach?'Usar só para o meu treino':'Usar como professor ou academia'}</Txt>
      <Txt muted>{coach?'A lista de alunos fica guardada e volta quando você trocar de novo.':'Você passa a ter uma lista de alunos neste aparelho. Seu treino continua nela.'}</Txt>
      <Button title={coach?'Trocar para aluno':'Trocar para professor'} kind="secondary" icon="swap-horizontal" onPress={()=>void change(coach?'solo':'coach',index.ownerName,reset)}/></Card>
    {account.enabled&&account.status!=='loading'&&<Card><Txt v="heading">Conta</Txt><AccountPanel kit={accountKit} intro="Entre para salvar seu histórico na conta. Sem ela, ele pode ser perdido se você trocar de celular ou desinstalar o app." dataNote={SYNC[sync]} deleteNote="Seu histórico sai da conta, mas continua neste aparelho. Seus vínculos com academias acabam, e as academias que você cadastrou são excluídas." signOutNote="Seu histórico fica guardado e volta quando você entrar de novo com esta conta." onDeleted={releaseAccount}/></Card>}
    <Card><Txt v="heading">Onde ficam os dados</Txt><Txt muted>{account.status==='signedIn'?'Cadastros, medidas e treinos ficam neste aparelho e na sua conta, onde só você tem acesso. Uma academia vinculada vê apenas o que você autorizar. O app funciona sem internet e envia as novidades quando ela volta.':'Cadastros, medidas e treinos ficam só neste aparelho e o app funciona sem internet. Se você desinstalar o app ou trocar de celular, pode perder tudo.'}</Txt><Button title="Política de Privacidade" kind="secondary" icon="open-outline" onPress={policy}/></Card>
    <AdsSettings/>
    <Txt v="small" muted>Os modelos de treino são sugestões. Antes de começar, converse com um profissional de educação física.</Txt>
  </Page>;
}
