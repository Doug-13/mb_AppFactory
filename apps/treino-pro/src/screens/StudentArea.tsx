import React from 'react';
import {IconButton,Page,TabItem} from '../ui';
import {useNav} from '../nav';
import {useStore} from '../store';
import {Today} from './Today';
import {Plan} from './Plan';
import {Measures} from './Measures';
import {Progress} from './Progress';
import {Tips} from './Tips';

export type TabId='today'|'plan'|'measures'|'progress'|'tips';
const TABS:{id:TabId;label:string;icon:string}[]=[{id:'today',label:'Hoje',icon:'barbell'},{id:'plan',label:'Treinos',icon:'list'},{id:'measures',label:'Medidas',icon:'body'},{id:'progress',label:'Evolução',icon:'trending-up'},{id:'tips',label:'Dicas',icon:'bulb'}];
export function StudentArea({tab,setTab}:{tab:TabId;setTab:(t:TabId)=>void}){
  const {index,student}=useStore();const {push,back}=useNav();const coach=index.mode==='coach';
  if(!student)return null;
  return <Page key={tab} title={coach||tab==='today'?student.name:TABS.find(t=>t.id===tab)!.label} subtitle={tab==='tips'?undefined:student.goal||undefined} onBack={coach?back:undefined}
    right={<><IconButton name="person-circle-outline" label="Cadastro" onPress={()=>push({name:'profile'})}/>{!coach&&<IconButton name="settings-outline" label="Ajustes" onPress={()=>push({name:'settings'})}/>}</>}
    tabs={TABS.filter(t=>!coach||t.id!=='tips').map(t=><TabItem key={t.id} icon={t.icon} label={t.label} active={t.id===tab} onPress={()=>setTab(t.id)}/>)}>
    {tab==='today'?<Today goPlan={()=>setTab('plan')} goTips={()=>setTab('tips')}/>:tab==='plan'?<Plan/>:tab==='measures'?<Measures/>:tab==='progress'?<Progress/>:<Tips/>}
  </Page>;
}
