import React,{useEffect,useState} from 'react';
import {AppState,Pressable,TextInput,Vibration,View} from 'react-native';
import {useKeepAwake} from 'expo-keep-awake';
import {MAX_KM,MAX_MINUTES,finishSession,lastEntry,parseNumber} from '@appfactory/training';
import type {ActiveSession,EntryLog,SetLog} from '@appfactory/training';
import {hasDistance} from '@appfactory/training/activities';
import {Button,Card,Icon,IconButton,Page,Plate,Txt,errorText,useDialog} from '../ui';
import {useNav} from '../nav';
import {useStore} from '../store';
import {plateOf,useTheme} from '../theme';
import {restScreen,useReminders} from '../reminders';
import {clock,entryLine,plural,relativeDay} from '../format';
import {ExerciseFigure,MovingFigure} from '../Figure';

type Rest={endsAt:number;name:string};
const valid=(s:SetLog,minutes?:boolean)=>{try{parseNumber(s.load,1500);parseNumber(s.km??'',MAX_KM);return (parseNumber(s.reps,minutes?MAX_MINUTES:undefined)??0)>0;}catch{return false;}};
const finished=(e:EntryLog)=>e.sets.every(s=>s.done);

export function SessionScreen(){
  const {active,student}=useStore();
  return active&&student?<Running session={active}/>:null;
}
function Running({session}:{session:ActiveSession}){
  useKeepAwake();
  const {student,updateActive,updateStudent,saveFailed}=useStore();const {back,replace,leave}=useNav();const show=useDialog();
  const [now,setNow]=useState(Date.now());const [rest,setRestState]=useState<Rest|null>(null);const {scheduleRest}=useReminders();const [busy,setBusy]=useState(false);
  const firstOpen=session.entries.findIndex(e=>!finished(e));
  const [open,setOpen]=useState<number>(firstOpen);
  useEffect(()=>{const id=setInterval(()=>setNow(Date.now()),500);return()=>clearInterval(id);},[]);
  useEffect(()=>{if(!rest||now<rest.endsAt)return;
    setRestState(null);
    // Fora do app, quem avisa é a notificação agendada: não cancelar nem vibrar depois da hora.
    if(AppState.currentState!=='active')return;
    scheduleRest(null);if(now-rest.endsAt<2000)Vibration.vibrate([0,350,150,350]);
  },[now,rest,scheduleRest]);
  const setRest=(next:Rest|null)=>{setRestState(next);scheduleRest(next);};
  useEffect(()=>{restScreen.open=true;return()=>{restScreen.open=false;};},[]);
  const total=session.entries.reduce((n,e)=>n+e.sets.length,0),done=session.entries.reduce((n,e)=>n+e.sets.filter(s=>s.done).length,0);
  const plan=student!.workouts.find(w=>w.id===session.workoutId);
  const setSets=(i:number,sets:SetLog[])=>{const entries=session.entries.map((e,n)=>n===i?{...e,sets}:e);updateActive({...session,entries});return entries;};
  function edit(i:number,k:number,patch:Partial<SetLog>){
    const sets=session.entries[i]!.sets,before=sets[k]!;
    setSets(i,sets.map((s,n)=>{
      if(n===k){const next={...s,...patch};return {...next,done:next.done&&valid(next,session.entries[i]!.minutes)};}
      // A nova carga vale também para as próximas séries que tinham a mesma carga.
      return patch.load!==undefined&&n>k&&!s.done&&s.load===before.load?{...s,load:patch.load}:s;
    }));
  }
  function check(i:number,k:number){
    const e=session.entries[i]!,s=e.sets[k]!;
    if(!s.done&&!valid(s,e.minutes)){show({title:e.minutes?'Confira o tempo':e.timed?'Confira o tempo e a carga':'Confira as repetições e a carga',text:e.minutes?'Informe os minutos, como 20 ou 22,5. A distância pode ficar vazia.':'Use apenas números. A carga pode ficar vazia quando o exercício não usa peso.'});return;}
    const entries=setSets(i,e.sets.map((x,n)=>n===k?{...x,done:!x.done}:x));
    if(s.done){setRest(null);return;}
    const more=entries.some(x=>!finished(x)),seconds=plan?.exercises.find(x=>x.id===e.exerciseId)?.rest??60;
    setRest(more&&seconds?{endsAt:Date.now()+seconds*1000,name:e.name}:null);
    if(finished(entries[i]!)){const next=[...entries.keys()].map(n=>(i+1+n)%entries.length).find(n=>!finished(entries[n]!));setOpen(next??-1);}
  }
  async function finish(){
    if(busy)return;setBusy(true);
    try{const result=finishSession(session);await updateStudent(s=>({...s,sessions:[...s.sessions.filter(x=>x.id!==result.id),result]}));updateActive(null);scheduleRest(null);replace({name:'done',sessionId:result.id,fresh:true});}
    catch(e){show({title:'Não foi possível concluir',text:errorText(e)});setBusy(false);}
  }
  const askFinish=()=>done===total||done===0?void finish():show({title:'Concluir agora?',text:`Você fez ${done} de ${total} séries. Só as marcadas entram no histórico.`,confirm:'Concluir treino',cancel:'Continuar treinando',onConfirm:()=>void finish()});
  const discard=()=>show({title:'Descartar este treino?',text:'As séries marcadas não serão salvas.',confirm:'Descartar treino',cancel:'Continuar treinando',danger:true,onConfirm:()=>{updateActive(null);scheduleRest(null);leave();}});
  return <Page title={session.workoutName} subtitle={`${clock((now-session.startedAt)/1000)} · ${done} de ${total} séries`} onBack={back} backIcon="chevron-down" right={<IconButton name="trash-outline" label="Descartar treino" onPress={discard}/>}
    footer={rest?<RestBar left={(rest.endsAt-now)/1000} onAdd={()=>setRest({...rest,endsAt:rest.endsAt+15000})} onSkip={()=>setRest(null)}/>:<Button title="Concluir treino" icon="checkmark" disabled={busy} onPress={askFinish}/>}>
    <Meter letter={session.letter} value={total?done/total:0}/>
    {saveFailed&&<Txt v="strong">Não foi possível gravar a última série. Verifique o espaço livre do aparelho e marque de novo.</Txt>}
    {session.entries.map((e,i)=><Exercise key={e.exerciseId+i} entry={e} letter={session.letter} open={open===i} note={plan?.exercises.find(x=>x.id===e.exerciseId)?.note??''} target={plan?.exercises.find(x=>x.id===e.exerciseId)?.reps??''} onToggle={()=>setOpen(open===i?-1:i)} onEdit={(k,p)=>edit(i,k,p)} onCheck={k=>check(i,k)}
      onAdd={e.sets.length<20?()=>setSets(i,[...e.sets,{...e.sets[e.sets.length-1]!,km:'',done:false}]):undefined} onDrop={e.sets.length>1&&!e.sets[e.sets.length-1]!.done?()=>setSets(i,e.sets.slice(0,-1)):undefined}/>)}
  </Page>;
}
function Meter({letter,value}:{letter:string;value:number}){
  const t=useTheme();
  return <View style={{flexDirection:'row',alignItems:'center',gap:12}}><Plate letter={letter}/><View accessibilityRole="progressbar" accessibilityValue={{min:0,max:100,now:Math.round(value*100)}} style={{flex:1,height:10,borderRadius:5,backgroundColor:t.sunken,overflow:'hidden'}}><View style={{width:`${value*100}%`,height:10,borderRadius:5,backgroundColor:plateOf(letter).fill}}/></View></View>;
}
function RestBar({left,onAdd,onSkip}:{left:number;onAdd:()=>void;onSkip:()=>void}){
  return <View style={{flexDirection:'row',alignItems:'center',gap:10}}><View style={{flex:1}}><Txt v="small" muted>Descanso</Txt><Txt v="title" style={{fontVariant:['tabular-nums']}}>{clock(Math.ceil(left))}</Txt></View><Button title="+15 s" kind="secondary" onPress={onAdd}/><Button title="Pular" onPress={onSkip}/></View>;
}
function Exercise({entry:e,letter,open,note,target,onToggle,onEdit,onCheck,onAdd,onDrop}:{entry:EntryLog;letter:string;open:boolean;note:string;target:string;onToggle:()=>void;onEdit:(k:number,p:Partial<SetLog>)=>void;onCheck:(k:number)=>void;onAdd?:()=>void;onDrop?:()=>void}){
  const t=useTheme();const {student}=useStore();const plate=plateOf(letter);
  const last=lastEntry(student!.sessions,e.name),done=e.sets.filter(s=>s.done).length,all=done===e.sets.length;
  const far=!!e.minutes&&hasDistance(e);
  const input=(k:number,field:'load'|'reps'|'km',label:string)=>{const s=e.sets[k]!;return <TextInput accessibilityLabel={`${label}, série ${k+1}`} value={s[field]??''} onChangeText={v=>onEdit(k,{[field]:v.replace(/[^\d.,]/g,'')})} keyboardType={field!=='reps'||e.minutes?'decimal-pad':'number-pad'} maxLength={7} selectTextOnFocus placeholder={field==='reps'?'0':'–'} placeholderTextColor={t.muted} style={{flex:1,minWidth:0,minHeight:48,borderRadius:12,backgroundColor:t.sunken,color:t.text,textAlign:'center',fontFamily:'BarlowCondensed_600SemiBold',fontSize:22,paddingVertical:4}}/>;};
  return <Card style={{gap:10,paddingVertical:8}}>
    <Pressable accessibilityRole="button" accessibilityState={{expanded:open}} accessibilityLabel={`${e.name}, ${done} de ${e.sets.length} séries`} onPress={onToggle} style={{minHeight:52,flexDirection:'row',alignItems:'center',gap:12}}>
      {!open&&<ExerciseFigure name={e.name} group={e.group}/>}
      <View style={{flex:1}}><Txt v={open?'heading':'strong'} muted={all&&!open}>{e.name}</Txt>{!open&&<Txt v="small" muted>{all?'Concluído':`${done} de ${plural(e.sets.length,'série','séries')}`}</Txt>}</View>
      <Icon name={all?'checkmark-circle':open?'chevron-up':'chevron-down'} color={all?t.good:t.muted}/>
    </Pressable>
    {open&&<>
      <View style={{flexDirection:'row',gap:14,alignItems:'center'}}><MovingFigure name={e.name} group={e.group}/><Txt v="small" muted style={{flex:1}}>{last?`Última vez, ${relativeDay(last.at)}: ${entryLine(last.entry)}`:e.minutes?far?'Primeira vez neste exercício. Anote o tempo e a distância do painel.':'Primeira vez neste exercício. Anote o tempo.':'Primeira vez neste exercício. Anote a carga que usar.'}{target&&!e.timed?`\nMeta: ${target} repetições`:''}</Txt></View>
      {note!==''&&<View style={{flexDirection:'row',gap:8,backgroundColor:t.sunken,borderRadius:12,padding:12}}><Icon name="chatbubble-ellipses-outline" size={18}/><Txt v="small" style={{flex:1}}>{note}</Txt></View>}
      <View style={{flexDirection:'row',gap:10}}><Txt v="small" muted style={{width:24}}>Nº</Txt>{!e.minutes&&<Txt v="small" muted style={{flex:1,textAlign:'center'}}>kg</Txt>}<Txt v="small" muted style={{flex:1,textAlign:'center'}}>{e.minutes?'minutos':e.timed?'segundos':'repetições'}</Txt>{far&&<Txt v="small" muted style={{flex:1,textAlign:'center'}}>km</Txt>}<View style={{width:52}}/></View>
      {e.sets.map((s,k)=><View key={k} style={{flexDirection:'row',alignItems:'center',gap:10}}>
        <Txt v="number" style={{width:24}}>{k+1}</Txt>{!e.minutes&&input(k,'load','Carga em quilos')}{input(k,'reps',e.minutes?'Minutos':e.timed?'Segundos':'Repetições')}{far&&input(k,'km','Distância em km')}
        <Pressable accessibilityRole="checkbox" aria-checked={s.done} accessibilityLabel={`Série ${k+1} feita`} onPress={()=>onCheck(k)} style={({pressed})=>({width:52,height:48,borderRadius:12,alignItems:'center',justifyContent:'center',borderWidth:2,borderColor:s.done?plate.fill:t.muted,backgroundColor:s.done?plate.fill:'transparent',opacity:pressed?.6:1})}><Icon name="checkmark" size={26} color={s.done?plate.ink:t.muted}/></Pressable>
      </View>)}
      <View style={{flexDirection:'row',justifyContent:'flex-end'}}>{onDrop&&<TextAction title="Tirar série" onPress={onDrop}/>}{onAdd&&<TextAction title="Mais uma série" onPress={onAdd}/>}</View>
    </>}
  </Card>;
}
function TextAction({title,onPress}:{title:string;onPress:()=>void}){return <Pressable accessibilityRole="button" onPress={onPress} style={({pressed})=>({minHeight:48,justifyContent:'center',paddingHorizontal:12,opacity:pressed?.5:1})}><Txt v="small" style={{fontWeight:'700'}}>{title}</Txt></Pressable>;}
