import React from 'react';
import {PREFERENCES,useAppearance} from '@appfactory/appearance';
import {Card,Chips,Icon,Txt,errorText,useDialog} from '../ui';
import {useNav} from '../nav';
import {useTheme} from '../theme';
import {useReminders} from '../reminders';
import {useSteps} from '../steps';
import {timeLabel} from '../format';
import {View} from 'react-native';

/** Cartões de Ajustes que valem nos dois modos. */
export function AppearanceCard(){
  const {preference,setPreference}=useAppearance();const show=useDialog();
  return <Card><Txt v="heading">Tema</Txt><Chips items={PREFERENCES} value={preference} onChange={p=>{setPreference(p).catch(e=>show({title:'Não foi possível salvar',text:errorText(e)}));}}/></Card>;
}
export function StepsCard(){
  const {push}=useNav();const {status,on}=useSteps();const t=useTheme();
  if(!on&&(!status||status==='none'))return null;
  return <Card label="Passos" onPress={()=>push({name:'steps'})} style={{flexDirection:'row',alignItems:'center'}}><View style={{flex:1,gap:2}}><Txt v="heading">Passos</Txt><Txt v="small" muted>{on?'Contagem ligada, pelo Health Connect':'Contar pelo Health Connect'}</Txt></View><Icon name="chevron-forward" color={t.muted}/></Card>;
}
export function RemindersCard(){
  const {push}=useNav();const {settings}=useReminders();const t=useTheme();
  const on=settings&&settings.days.length>0;
  return <Card label="Lembretes" onPress={()=>push({name:'reminders'})} style={{flexDirection:'row',alignItems:'center'}}><View style={{flex:1,gap:2}}><Txt v="heading">Lembretes</Txt><Txt v="small" muted>{on?`Dias de treino às ${timeLabel(settings.time)}`:'Dias de treino, medidas e fim do descanso'}</Txt></View><Icon name="chevron-forward" color={t.muted}/></Card>;
}
