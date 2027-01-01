import React,{useState} from 'react';
import {View} from 'react-native';
import {encodeProgress,formatNumber,loadHistory,trainedExercises,weeklyCounts} from '@appfactory/training';
import {Button,Card,Chips,Empty,Icon,Plate,Txt,errorText,useDialog} from '../ui';
import {AdCard} from '../Ads';
import {useNav} from '../nav';
import {useStore} from '../store';
import {useTheme} from '../theme';
import {LineChart,WeekBars} from '../charts';
import {duration,plural,relativeDay} from '../format';
import {activitiesOf,reportYears,yearReport} from '@appfactory/training/activities';
import {ReceiveSheet,SendSheet} from './Exchange';
import {ActivityCard} from './Activities';

export function Progress(){
  const {index,student}=useStore();const {push}=useNav();const show=useDialog();const t=useTheme();
  const [picked,setPicked]=useState('');const [limit,setLimit]=useState(10);const [message,setMessage]=useState('');const [receive,setReceive]=useState(false);
  if(!student)return null;
  const coach=index.mode==='coach',names=trainedExercises(student.sessions),name=names.includes(picked)?picked:names[0];
  const points=name?loadHistory(student.sessions,name):[],gain=points.length>1?points[points.length-1]!.value-points[0]!.value:0;
  const sessions=[...student.sessions].sort((a,b)=>b.finishedAt-a.finishedAt),activities=activitiesOf(student);
  const history=[...sessions.map(s=>({at:s.finishedAt,s,a:null})),...activities.map(a=>({at:a.at,s:null,a}))].sort((a,b)=>b.at-a.at);
  const report=yearReport(student,reportYears(student)[0]!);
  const send=()=>{try{setMessage(`Oi! Esta é minha evolução no Treino Pro.\n\nNo app, abra meu cadastro, toque em Evolução, Receber do aluno, e cole esta mensagem inteira:\n\n${encodeProgress(student)}`);}catch(e){show({title:'Ainda não dá para enviar',text:errorText(e)});}};
  const exchange=<>{coach?<Button title="Receber do aluno" kind="secondary" icon="download-outline" onPress={()=>setReceive(true)}/>:history.length>0&&<Button title="Enviar ao professor" kind="secondary" icon="paper-plane-outline" onPress={send}/>}
    {message!==''&&<SendSheet title="Enviar evolução" intro="Seu professor recebe suas medidas os 12 treinos e as 20 atividades mais recentes." message={message} onClose={()=>setMessage('')}/>}{receive&&<ReceiveSheet onClose={()=>setReceive(false)}/>}</>;
  const log=<Button title="Lançar atividade" kind="secondary" icon="add" onPress={()=>push({name:'activity'})}/>;
  if(!history.length)return <><Empty icon="trending-up-outline" title="A evolução começa no primeiro treino" text={coach?'Ela aparece quando você registra um treino aqui ou recebe os treinos do celular do aluno.':'Conclua um treino e volte aqui para ver suas cargas e sua frequência.'}/>{log}{exchange}</>;
  return <>
    <Card label={`Relatório de ${report.year}`} onPress={()=>push({name:'year'})} style={{flexDirection:'row',alignItems:'center'}}><View style={{flex:1,gap:2}}><Txt v="heading">Relatório de {report.year}</Txt><Txt v="small" muted>{report.days?`${plural(report.days,'dia ativo','dias ativos')} · ${duration(report.seconds)} em movimento`:'Ainda sem registros neste ano'}</Txt></View><Icon name="chevron-forward" color={t.muted}/></Card>
    {name&&<Card><Txt v="heading">Maior carga por treino</Txt><Chips items={names.map(n=>({id:n,label:n}))} value={name} onChange={setPicked}/>
      <LineChart key={name} points={points} unit="kg"/>
      <Txt v="small" muted>{points.length<2?'Repita este exercício para ver a linha crescer.':gain>0?`+${formatNumber(gain)} kg desde o primeiro registro.`:gain<0?`−${formatNumber(-gain)} kg desde o primeiro registro.`:'Mesma carga do primeiro registro.'}</Txt>
    </Card>}
    {sessions.length>0&&<Card><Txt v="heading">Treinos por semana</Txt><WeekBars weeks={weeklyCounts(sessions,8)}/></Card>}
    {log}{exchange}
    <Txt v="heading">Histórico</Txt>
    {history.slice(0,limit).map(({s,a},i)=><React.Fragment key={a?a.id:s.id}>{i===3&&!coach&&<AdCard place="historico" compact/>}{a?<ActivityCard activity={a} measures={student.measures}/>:<Card label={`Ver treino ${s.letter}, ${relativeDay(s.finishedAt)}`} onPress={()=>push({name:'done',sessionId:s.id})} style={{flexDirection:'row',alignItems:'center',gap:14,padding:14}}><Plate letter={s.letter}/><View style={{flex:1}}><Txt v="strong" lines={1}>{s.workoutName}</Txt><Txt v="small" muted>{relativeDay(s.finishedAt)} · {plural(s.entries.length,'exercício','exercícios')}</Txt></View><Icon name="chevron-forward" color={t.muted}/></Card>}</React.Fragment>)}
    {history.length>limit&&<Button title="Ver mais" kind="secondary" onPress={()=>setLimit(limit+20)}/>}
  </>;
}
