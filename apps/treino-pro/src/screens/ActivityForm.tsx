import React,{useState} from 'react';
import {Pressable,View} from 'react-native';
import {MAX_KM,formatNumber,newId,parseNumber} from '@appfactory/training';
import type {Activity} from '@appfactory/training';
import {KINDS,activitiesOf,activityKcal,activityName,kindOf,speedOf,weightAt} from '@appfactory/training/activities';
import {Button,Card,Chips,Field,IconButton,Page,Txt,errorText,useDialog} from '../ui';
import {useLeaveGuard,useNav} from '../nav';
import {useStore} from '../store';
import {useTheme} from '../theme';
import {clock,duration,kcalText,kmText,relativeDay} from '../format';
import {SportIcon} from './Activities';

const DAY_MINUTES=1440;
const noon=(daysAgo:number)=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate()-daysAgo,12).getTime();};
const sameDay=(a:number,b:number)=>new Date(a).toDateString()===new Date(b).toDateString();
const typed=(at:number)=>{const d=new Date(at);return [d.getDate(),d.getMonth()+1,d.getFullYear()].map(n=>String(n).padStart(2,'0')).join('/');};
function readDate(text:string){
  const m=/^\s*(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\s*$/.exec(text);
  const d=m?new Date(+m[3]!,+m[2]!-1,+m[1]!,12):null;
  if(!d||d.getDate()!==+m![1]!||d.getMonth()!==+m![2]!-1||d.getFullYear()<2000)throw new Error('Use dia, mês e ano, como 05/03/2026.');
  if(d.getTime()>noon(0))throw new Error('A data não pode estar no futuro.');
  return d.getTime();
}
const quiet=(text:string,max:number)=>{try{return parseNumber(text,max)??0;}catch{return 0;}};
const field=(n:number)=>formatNumber(n).replace(/\./g,'');

export function ActivityForm({id,saved}:{id?:string;saved?:boolean}){
  const {index,student,updateStudent}=useStore();const {back,leave,push,replace}=useNav();const show=useDialog();const t=useTheme();
  const old=student&&id?activitiesOf(student).find(a=>a.id===id):undefined;
  const ago=old?[0,1,2,3,4,5,6].find(n=>sameDay(noon(n),old.at)):0;
  const [kind,setKind]=useState(old?.kind??'');const [name,setName]=useState(old?.name??'');const [day,setDay]=useState(ago===undefined?'outra':String(ago));
  const [date,setDate]=useState(old?typed(old.at):'');const [minutes,setMinutes]=useState(old?field(old.seconds/60):'');const [km,setKm]=useState(old?.km?field(old.km):'');
  const [level,setLevel]=useState(String(old?.level??0));const [note,setNote]=useState(old?.note??'');
  const [errors,setErrors]=useState<{name?:string;date?:string;minutes?:string;km?:string}>({});const [busy,setBusy]=useState(false);
  const now=JSON.stringify([kind,name,day,date,minutes,km,level,note]);const [start]=useState(now);
  useLeaveGuard(now!==start&&!busy,()=>show({title:'Sair sem salvar?',text:'Esta atividade não será guardada.',confirm:'Descartar',cancel:'Continuar',danger:true,onConfirm:leave}));
  if(!student)return null;
  const type=kind?kindOf(kind):null,canKm=!!type?.km;
  const pick=(k:string)=>{setKind(k);setLevel(String(kindOf(k).levels.length===3?1:0));if(!kindOf(k).km)setKm('');setErrors({});};
  const seconds=Math.round(quiet(minutes,DAY_MINUTES)*60),distance=canKm?quiet(km,MAX_KM):0,speed=speedOf(distance,seconds);
  const bySpeed=!!type?.speed&&speed>0;
  let at=day==='outra'?0:Number(day)?noon(Number(day)):Date.now();if(!at)try{at=readDate(date);}catch{at=Date.now();}
  if(old&&sameDay(at,old.at))at=old.at;
  const weight=weightAt(student.measures,at),kcal=type&&seconds?activityKcal({kind,level:Number(level),km:distance||null,seconds},weight):null;
  async function save(){
    const bad:typeof errors={};
    if(kind==='outra'&&!name.trim())bad.name='Diga qual foi a atividade.';
    if(day==='outra')try{readDate(date);}catch(e){bad.date=errorText(e);}
    try{if(!parseNumber(minutes,DAY_MINUTES))bad.minutes='Informe quantos minutos durou.';}catch(e){bad.minutes=errorText(e);}
    if(canKm)try{parseNumber(km,MAX_KM);if(type!.max&&speed>type!.max)bad.km=`Daria ${formatNumber(Math.round(speed))} km/h. Confira a distância e o tempo.`;}catch(e){bad.km=errorText(e);}
    setErrors(bad);if(Object.keys(bad).length||busy)return;
    setBusy(true);
    const item:Activity={id:old?.id??newId(),kind,...(kind==='outra'?{name:name.trim()}:{}),at,seconds,km:distance||null,level:Number(level),note:note.trim()};
    try{await updateStudent(s=>({...s,activities:[...activitiesOf(s).filter(a=>a.id!==item.id),item]}));if(old||index.mode!=='solo')leave();else replace({name:'activity',id:item.id,saved:true});}catch(e){show({title:'Não foi possível salvar',text:errorText(e)});setBusy(false);}
  }
  const remove=()=>show({title:'Excluir esta atividade?',text:'Ela sai do histórico e do relatório do ano.',confirm:'Excluir atividade',danger:true,onConfirm:()=>{updateStudent(s=>({...s,activities:activitiesOf(s).filter(a=>a.id!==id)})).then(leave).catch(e=>show({title:'Não foi possível excluir',text:errorText(e)}));}});
  if(!type)return <Page title="Lançar atividade" onBack={back}>
    <Txt muted>O que você fez?</Txt>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:10}}>{KINDS.map(k=><Pressable key={k.id} accessibilityRole="button" accessibilityLabel={k.label} onPress={()=>pick(k.id)} style={({pressed})=>({flexGrow:1,flexBasis:'30%',maxWidth:'32%',minHeight:96,paddingVertical:12,paddingHorizontal:6,borderRadius:16,backgroundColor:t.surface,alignItems:'center',justifyContent:'center',gap:6,opacity:pressed?.6:1})}>
      <SportIcon icon={k.icon} size={32} plain/><Txt v="small" style={{textAlign:'center',fontWeight:'600'}}>{k.label}</Txt>
    </Pressable>)}</View>
  </Page>;
  if(old&&saved)return <Page onBack={back} backIcon="close" footer={<Button title="Voltar" kind="secondary" onPress={back}/>}>
    <View style={{flexDirection:'row',alignItems:'center',gap:16}}><SportIcon icon={type.icon} size={72}/><View style={{flex:1}}><Txt v="title">Atividade salva</Txt><Txt muted>{[activityName(old),duration(old.seconds),old.km?kmText(old.km):''].filter(Boolean).join(' · ')}</Txt></View></View>
    <Button title="Postar atividade" icon="camera-outline" onPress={()=>push({name:'post',source:{activity:old.id}})}/>
  </Page>;
  return <Page title={old?'Editar atividade':'Lançar atividade'} onBack={back} right={old?<IconButton name="trash-outline" label="Excluir atividade" onPress={remove}/>:undefined} footer={<Button title="Salvar atividade" disabled={busy} onPress={()=>void save()}/>}>
    <View style={{flexDirection:'row',alignItems:'center',gap:14}}><SportIcon icon={type.icon} size={64}/><Txt v="title" style={{flex:1}}>{type.label==='Outra'?'Outra atividade':activityName({kind})}</Txt><Pressable accessibilityRole="button" onPress={()=>setKind('')} style={({pressed})=>({minHeight:48,justifyContent:'center',paddingHorizontal:8,opacity:pressed?.5:1})}><Txt v="small" style={{fontWeight:'700'}}>Trocar</Txt></Pressable></View>
    {kind==='outra'&&<Field label="Qual atividade" value={name} maxLength={40} placeholder="Ex.: surfe" error={errors.name} onChangeText={v=>{setName(v);setErrors({...errors,name:undefined});}}/>}
    <View style={{gap:8}}><Txt v="small" style={{fontWeight:'600'}}>Dia</Txt><Chips items={[...[0,1,2,3,4,5,6].map(n=>({id:String(n),label:relativeDay(noon(n)).replace(/^./,c=>c.toUpperCase())})),{id:'outra',label:'Outra data'}]} value={day} onChange={setDay}/></View>
    {day==='outra'&&<Field label="Data" value={date} maxLength={10} placeholder="dd/mm/aaaa" keyboardType="numbers-and-punctuation" error={errors.date} onChangeText={v=>{setDate(v);setErrors({...errors,date:undefined});}}/>}
    <View style={{flexDirection:'row',gap:12}}>
      <View style={{flex:1}}><Field label="Tempo" suffix="min" keyboardType="decimal-pad" value={minutes} maxLength={7} error={errors.minutes} onChangeText={v=>{setMinutes(v);setErrors({...errors,minutes:undefined,km:undefined});}}/></View>
      {canKm&&<View style={{flex:1}}><Field label="Distância" suffix="km" keyboardType="decimal-pad" value={km} maxLength={6} placeholder="Opcional" error={errors.km} onChangeText={v=>{setKm(v);setErrors({...errors,km:undefined});}}/></View>}
    </View>
    {!bySpeed&&type.levels.length>1&&<View style={{gap:8}}><Txt v="small" style={{fontWeight:'600'}}>{type.id==='tenis'?'Jogo':type.id==='futebol'||type.id==='volei'||type.id==='basquete'?'Tipo de jogo':'Ritmo'}</Txt><Chips items={type.levels.map(([label],i)=>({id:String(i),label}))} value={level} onChange={setLevel}/></View>}
    <Card style={{gap:4}}>
      <Txt v="small" muted>Calorias, estimativa</Txt>
      <Txt v="title">{kcal?'≈ '+kcalText(kcal):'–'}</Txt>
      {speed>0&&speed<=(type.max??999)&&<Txt>{kind==='corrida'||kind==='caminhada'||kind==='trilha'?`Ritmo de ${clock(Math.round(seconds/distance))} por km`:`Média de ${formatNumber(Math.round(speed*10)/10)} km/h`}</Txt>}
      <Txt v="small" muted>{weight?`Conta feita com ${formatNumber(weight)} kg e a intensidade média da atividade. O gasto real varia de pessoa para pessoa.`:'Registre seu peso em Medidas para ver a estimativa.'}</Txt>
    </Card>
    <Field label="Observação" value={note} maxLength={300} multiline placeholder="Opcional" onChangeText={setNote}/>
    {old&&index.mode==='solo'&&now===start&&<Button title="Postar atividade" kind="secondary" icon="camera-outline" onPress={()=>push({name:'post',source:{activity:old.id}})}/>}
  </Page>;
}
