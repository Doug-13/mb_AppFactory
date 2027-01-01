import React from 'react';
import {View} from 'react-native';
import {countSets,formatNumber,newRecords,volume} from '@appfactory/training';
import {sessionKcal,sessionKm,weightAt} from '@appfactory/training/activities';
import {Button,Card,IconButton,Page,Plate,Txt,errorText,useDialog} from '../ui';
import {AdCard} from '../Ads';
import {useNav} from '../nav';
import {useStore} from '../store';
import {useTheme} from '../theme';
import {sessionMinutes} from '../post';
import {entryLine,fullDate,kcalText,kmText,relativeDay} from '../format';

export function SessionDone({sessionId,fresh}:{sessionId:string;fresh:boolean}){
  const {index,student,updateStudent}=useStore();const {back,leave,push}=useNav();const show=useDialog();const t=useTheme();
  const s=student?.sessions.find(x=>x.id===sessionId);
  if(!s||!student)return null;
  const records=newRecords(s,student.sessions.filter(x=>x.finishedAt<s.finishedAt));
  const kg=volume(s),km=sessionKm(s),kcal=sessionKcal(s,weightAt(student.measures,s.finishedAt));
  const facts=[{label:'Duração',value:sessionMinutes(s)+' min'},{label:'Séries',value:String(countSets(s))},...(kg?[{label:'Peso levantado',value:formatNumber(Math.round(kg))+' kg'}]:[]),...(km?[{label:'Distância',value:kmText(km)}]:[]),...(kcal?[{label:'Calorias (estimativa)',value:kcalText(kcal)}]:[])];
  const remove=()=>show({title:'Excluir este treino do histórico?',text:'As cargas dele saem dos gráficos.',confirm:'Excluir treino',danger:true,onConfirm:()=>{updateStudent(x=>({...x,sessions:x.sessions.filter(y=>y.id!==s.id)})).then(leave).catch(e=>show({title:'Não foi possível excluir',text:errorText(e)}));}});
  return <Page title={fresh?undefined:'Treino '+s.letter} subtitle={fresh?undefined:fullDate(s.finishedAt)} onBack={back} backIcon={fresh?'close':'arrow-back'} right={fresh?undefined:<IconButton name="trash-outline" label="Excluir treino" onPress={remove}/>} footer={fresh?<Button title="Voltar ao início" kind="secondary" onPress={back}/>:undefined}>
    <View style={{flexDirection:'row',alignItems:'center',gap:16}}><Plate letter={s.letter} size={72}/><View style={{flex:1}}><Txt v="title">{fresh?'Treino concluído':s.workoutName}</Txt><Txt muted>{fresh?s.workoutName:relativeDay(s.finishedAt)}</Txt></View></View>
    <Card style={{flexDirection:'row',flexWrap:'wrap',gap:20}}>{facts.map(f=><View key={f.label} style={{flexGrow:1}}><Txt v="small" muted>{f.label}</Txt><Txt v="heading">{f.value}</Txt></View>)}</Card>
    {index.mode==='solo'&&<Button title="Postar treino" kind={fresh?'primary':'secondary'} icon="camera-outline" onPress={()=>push({name:'post',source:{session:s.id}})}/>}
    {records.length>0&&<Card><Txt v="heading">{records.length===1?'Nova maior carga':'Novas maiores cargas'}</Txt>{records.map(r=><View key={r.name} style={{flexDirection:'row',gap:12,alignItems:'baseline'}}><Txt style={{flex:1}}>{r.name}</Txt><Txt v="small" muted>{formatNumber(r.previous)} kg para</Txt><Txt v="number">{formatNumber(r.load)} kg</Txt></View>)}</Card>}
    {fresh&&index.mode==='solo'&&<AdCard place="concluido"/>}
    <Card style={{gap:0,paddingVertical:6}}>{s.entries.map((e,i)=><View key={i} style={{paddingVertical:12,borderTopWidth:i?1:0,borderColor:t.border,gap:2}}><Txt v="strong">{e.name}</Txt><Txt v="small" muted>{entryLine(e)}</Txt></View>)}</Card>
  </Page>;
}
