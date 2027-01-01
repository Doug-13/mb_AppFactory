import React,{useState} from 'react';
import {View} from 'react-native';
import {letterOf,nextWorkoutIndex,startSession,weekDays} from '@appfactory/training';
import {Button,Card,Icon,Plate,Txt,errorText,useDialog} from '../ui';
import {useNav} from '../nav';
import {useStore} from '../store';
import {plateOf,useTheme} from '../theme';
import {WEEKDAYS,planLine,plural,relativeDay} from '../format';
import {useReminders} from '../reminders';
import {StartPlan} from './StartPlan';
import {TipOfDay} from './Tips';
import {activitiesOf,activityName,kindOf} from '@appfactory/training/activities';
import {SportIcon} from './Activities';
import {StepsToday} from './Steps';
import {AdCard} from '../Ads';
import {BodyFigure,ExerciseFigure} from '../Figure';

export function Today({goPlan,goTips}:{goPlan:()=>void;goTips:()=>void}){
  const {index,student,active,updateActive}=useStore();const {settings:reminders,change}=useReminders();const {push}=useNav();const show=useDialog();const t=useTheme();
  const [chosen,setChosen]=useState<number|null>(null);
  if(!student)return null;
  const next=nextWorkoutIndex(student);
  const log=<Card label="Lançar atividade" onPress={()=>push({name:'activity'})} style={{flexDirection:'row',alignItems:'center',gap:14,padding:14}}><SportIcon icon="run"/><View style={{flex:1}}><Txt v="strong">Lançar atividade</Txt><Txt v="small" muted>Corrida, futebol, vôlei e outras fora da academia</Txt></View><Icon name="add"/></Card>;
  if(next<0&&!active)return <><StartPlan onReady={goPlan}/>{log}{index.mode==='solo'&&<StepsToday/>}</>;
  const picked=chosen!==null&&student.workouts[chosen]?.exercises.length?chosen:next;
  const workout=student.workouts[picked];
  const letter=active?active.letter:letterOf(picked),plate=plateOf(letter);
  const week=weekDays(student.sessions),count=week.reduce((n,d)=>n+d.letters.length,0),today=(new Date().getDay()+6)%7;
  const extra=activitiesOf(student).filter(a=>a.at>=week[0]!.at),onDay=week.map((d,i)=>extra.filter(a=>a.at>=d.at&&(i===6||a.at<week[i+1]!.at)).pop());
  const last=student.sessions.reduce<typeof student.sessions[number]|null>((a,b)=>!a||b.finishedAt>a.finishedAt?b:a,null);
  const others=student.workouts.map((w,i)=>({w,i})).filter(({w,i})=>w.exercises.length&&i!==picked);
  const doneSets=active?active.entries.reduce((n,e)=>n+e.sets.filter(s=>s.done).length,0):0;
  function start(){try{updateActive(startSession(student!,picked));push({name:'session'});}catch(e){show({title:'Não foi possível começar',text:errorText(e)});}}
  return <>
    <View style={{backgroundColor:plate.fill,borderRadius:24,padding:22,gap:16,overflow:'hidden'}}>
      <View style={{position:'absolute',right:-70,top:-50,width:260,height:260,borderRadius:130,borderWidth:3,borderColor:plate.ink,opacity:.22}}/>
      <View style={{position:'absolute',right:-30,top:-10,width:180,height:180,borderRadius:90,borderWidth:3,borderColor:plate.ink,opacity:.22}}/>
      <View style={{flexDirection:'row',justifyContent:'space-between'}}>
        <View style={{flex:1,gap:4,paddingRight:12}}>
          <Txt color={plate.ink} style={{fontWeight:'600'}}>{active?'Treino em andamento':picked===next?'Seu próximo treino':'Treino escolhido'}</Txt>
          <Txt v="title" color={plate.ink}>{active?active.workoutName:workout?.name}</Txt>
        </View>
        <Txt color={plate.ink} style={{fontFamily:'BarlowCondensed_700Bold',fontSize:112,lineHeight:112,width:76,textAlign:'center'}}>{letter}</Txt>
      </View>
      <Txt color={plate.ink}>{active?plural(doneSets,'série feita','séries feitas'):plural(workout?.exercises.length??0,'exercício','exercícios')+' · '+plural(workout?.exercises.reduce((n,e)=>n+e.sets,0)??0,'série','séries')}</Txt>
      <Button title={active?'Continuar treino':'Começar treino '+letter} icon="play" fill={plate.ink} ink={plate.ink==='#FFFFFF'?'#15181D':'#FFFFFF'} onPress={active?()=>push({name:'session'}):start}/>
    </View>
    <Card>
      <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'baseline'}}><Txt v="heading">Esta semana</Txt><Txt muted>{plural(count,'treino','treinos')}{extra.length?' · '+plural(extra.length,'atividade','atividades'):''}</Txt></View>
      <View style={{flexDirection:'row',justifyContent:'space-between'}}>
        {week.map((d,i)=><View key={d.at} style={{alignItems:'center',gap:6}}>
          <Txt v="small" muted={i!==today} style={i===today&&{fontWeight:'700'}}>{WEEKDAYS[i]}</Txt>
          {d.letters.length?<Plate letter={d.letters[d.letters.length-1]!} size={32}/>:onDay[i]?<View accessible accessibilityLabel={activityName(onDay[i]!)}><SportIcon icon={kindOf(onDay[i]!.kind).icon} size={32}/></View>:<View style={{width:32,height:32,borderRadius:16,backgroundColor:t.sunken,borderWidth:i===today?2:0,borderColor:t.muted}}/>}
        </View>)}
      </View>
      {last&&<Txt v="small" muted>Último: treino {last.letter}, {relativeDay(last.finishedAt)}</Txt>}
    </Card>
    {log}
    {index.mode==='solo'&&<StepsToday/>}
    {!active&&index.mode==='solo'&&reminders&&!reminders.asked&&student.sessions.length>0&&<Card><Txt v="heading">Quer um lembrete nos dias de treino?</Txt><Button title="Escolher os dias" icon="notifications-outline" onPress={()=>push({name:'reminders'})}/><Button title="Agora não" kind="secondary" onPress={()=>void change({}).catch(()=>{})}/></Card>}
    {!active&&index.mode==='solo'&&<TipOfDay onMore={goTips}/>}
    {!active&&index.mode==='solo'&&<AdCard place="hoje" compact/>}
    {!active&&others.length>0&&<View style={{gap:10}}><Txt v="heading">Fazer outro treino</Txt>
      {others.map(({w,i})=><Card key={w.id} label={'Escolher treino '+letterOf(i)} onPress={()=>setChosen(i)} style={{flexDirection:'row',alignItems:'center',padding:14,gap:14}}><Plate letter={letterOf(i)}/><View style={{flex:1}}><Txt v="strong" lines={1}>{w.name}</Txt><Txt v="small" muted>{plural(w.exercises.length,'exercício','exercícios')}</Txt></View><BodyFigure size={64} groups={[...new Set(w.exercises.map(e=>e.group))].join('|')}/></Card>)}
    </View>}
    {!active&&workout&&<View style={{gap:10}}><Txt v="heading">No treino {letter}</Txt><Card style={{gap:0,paddingVertical:4}}>
      {workout.exercises.map((e,i)=><View key={e.id} style={{paddingVertical:10,borderTopWidth:i?1:0,borderColor:t.border,flexDirection:'row',gap:14,alignItems:'center'}}><ExerciseFigure name={e.name} group={e.group} size={64}/><Txt style={{flex:1}}>{e.name}</Txt><Txt v="small" muted>{planLine(e)}</Txt></View>)}
    </Card></View>}
  </>;
}
