import React,{useMemo,useState} from 'react';
import {View} from 'react-native';
import {METRICS,metricHistory,weeklyCounts} from '@appfactory/training';
import type {MetricKey} from '@appfactory/training';
import {cleanShared,gymErrorText} from '@appfactory/training/gym';
import {Button,Card,Chips,Icon,Page,Plate,Txt,useDialog} from '../ui';
import {LineChart,WeekBars} from '../charts';
import {useGymCall,useGymData} from '../gyms';
import {useNav} from '../nav';
import {useTheme} from '../theme';
import {entryLine,plural,relativeDay} from '../format';
import {Loading} from './Gyms';

/** O que um aluno vinculado compartilha, só para leitura. */
export function GymStudent({gym,user}:{gym:string;user:string}){
  const {back}=useNav();const call=useGymCall();const show=useDialog();const t=useTheme();
  const {data,error,reload}=useGymData<unknown>('gym_student',{gym,user});
  const s=useMemo(()=>data?cleanShared(data):null,[data]);
  const [metric,setMetric]=useState<MetricKey>('weight');const [open,setOpen]=useState('');const [limit,setLimit]=useState(10);
  if(!s)return <Page title="Aluno" onBack={back}><Loading error={error} onRetry={()=>void reload()}/></Page>;
  const rows=METRICS.map(m=>({...m,points:metricHistory(s.measures??[],m.key)})).filter(m=>m.points.length),shown=rows.find(r=>r.key===metric)??rows[0];
  const sessions=[...(s.sessions??[])].reverse();
  const remove=()=>show({title:`Desvincular ${s.name}?`,text:'A academia deixa de ver este aluno. Os dados continuam com ele.',confirm:'Desvincular aluno',danger:true,onConfirm:()=>{call('gym_remove_student',{gym,user}).then(back).catch(e=>show({title:'Não foi possível desvincular',text:gymErrorText(e)}));}});
  return <Page title={s.name} onBack={back}>
    <Txt v="heading">Medidas</Txt>
    {s.measures===null?<Txt muted>O aluno não compartilha as medidas.</Txt>:!shown?<Txt muted>Ainda não há medidas registradas.</Txt>:
      <Card><Chips items={rows.map(r=>({id:r.key,label:r.label}))} value={shown.key} onChange={setMetric}/><LineChart key={shown.key} points={shown.points} unit={shown.unit}/></Card>}
    <Txt v="heading">Treinos</Txt>
    {s.sessions===null?<Txt muted>O aluno não compartilha os treinos.</Txt>:!sessions.length?<Txt muted>Ainda não há treinos registrados.</Txt>:<>
      <Card><Txt v="strong">Treinos por semana</Txt><WeekBars weeks={weeklyCounts(sessions,8)}/></Card>
      {sessions.slice(0,limit).map(x=><Card key={x.id} label={`Ver treino ${x.letter}, ${relativeDay(x.finishedAt)}`} onPress={()=>setOpen(open===x.id?'':x.id)} style={{padding:14}}>
        <View style={{flexDirection:'row',alignItems:'center',gap:14}}><Plate letter={x.letter}/><View style={{flex:1}}><Txt v="strong" lines={1}>{x.workoutName}</Txt><Txt v="small" muted>{relativeDay(x.finishedAt)} · {plural(x.entries.length,'exercício','exercícios')}</Txt></View><Icon name={open===x.id?'chevron-up':'chevron-down'} color={t.muted}/></View>
        {open===x.id&&x.entries.map((e,i)=><View key={i} style={{gap:2,paddingTop:10,borderTopWidth:1,borderColor:t.border}}><Txt v="strong">{e.name}</Txt><Txt v="small" muted>{entryLine(e)}</Txt></View>)}
      </Card>)}
      {sessions.length>limit&&<Button title="Ver mais" kind="secondary" onPress={()=>setLimit(limit+20)}/>}
    </>}
    <Button title="Desvincular aluno" kind="secondary" onPress={remove}/>
  </Page>;
}
