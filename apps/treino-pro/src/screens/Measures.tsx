import React,{useState} from 'react';
import {View} from 'react-native';
import {METRICS,bmi,formatNumber,metricHistory} from '@appfactory/training';
import type {MetricKey} from '@appfactory/training';
import {Button,Card,Chips,Empty,IconButton,Txt,errorText,useDialog} from '../ui';
import {useNav} from '../nav';
import {useStore} from '../store';
import {useTheme} from '../theme';
import {LineChart} from '../charts';
import {fullDate} from '../format';

const signed=(n:number)=>n===0?'sem mudança':(n>0?'+':'−')+formatNumber(Math.abs(n));
export function Measures(){
  const {student,updateStudent}=useStore();const {push}=useNav();const show=useDialog();const t=useTheme();const [metric,setMetric]=useState<MetricKey>('weight');
  if(!student)return null;
  const add=<Button title="Registrar medidas" icon="add" onPress={()=>push({name:'measure'})}/>;
  if(!student.measures.length)return <><Empty icon="body-outline" title="Registre as primeiras medidas" text="Peso e circunferências de hoje são o ponto de partida para comparar daqui a algumas semanas."/>{add}</>;
  const rows=METRICS.map(m=>({...m,points:metricHistory(student.measures,m.key)})).filter(m=>m.points.length);
  const shown=rows.find(r=>r.key===metric)??rows[0]!;
  const weight=metricHistory(student.measures,'weight').pop();
  const remove=(id:string,at:number)=>show({title:'Excluir estas medidas?',text:'Registro de '+fullDate(at)+'.',confirm:'Excluir medidas',danger:true,onConfirm:()=>{updateStudent(s=>({...s,measures:s.measures.filter(m=>m.id!==id)})).catch(e=>show({title:'Não foi possível excluir',text:errorText(e)}));}});
  return <>
    {add}
    <Card><Chips items={rows.map(r=>({id:r.key,label:r.label}))} value={shown.key} onChange={setMetric}/><LineChart key={shown.key} points={shown.points} unit={shown.unit}/></Card>
    <Card style={{gap:0,paddingVertical:6}}>
      {rows.map((r,i)=>{const now=r.points[r.points.length-1]!.value;return <View key={r.key} style={{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:12,borderTopWidth:i?1:0,borderColor:t.border}}><Txt style={{flex:1}}>{r.label}</Txt><Txt v="small" muted>{r.points.length>1?signed(now-r.points[0]!.value)+(now!==r.points[0]!.value?' desde o início':''):'início'}</Txt><Txt v="number" style={{minWidth:78,textAlign:'right'}}>{formatNumber(now)} {r.unit}</Txt></View>;})}
      {weight&&student.height&&<View style={{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:12,borderTopWidth:1,borderColor:t.border}}><Txt style={{flex:1}}>IMC</Txt><Txt v="number">{formatNumber(bmi(weight.value,student.height))}</Txt></View>}
    </Card>
    <Txt v="heading">Registros</Txt>
    {[...student.measures].sort((a,b)=>b.at-a.at).map(m=><Card key={m.id} style={{flexDirection:'row',alignItems:'center',paddingVertical:10,paddingRight:6}}><View style={{flex:1,gap:2}}><Txt v="strong">{fullDate(m.at)}</Txt><Txt v="small" muted>{METRICS.filter(x=>m.values[x.key]!==undefined).map(x=>`${x.label} ${formatNumber(m.values[x.key]!)} ${x.unit}`).join(' · ')}</Txt></View><IconButton name="trash-outline" label={'Excluir medidas de '+fullDate(m.at)} color={t.muted} onPress={()=>remove(m.id,m.at)}/></Card>)}
  </>;
}
