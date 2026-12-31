import React,{useState} from 'react';
import {Pressable,Switch,View} from 'react-native';
import {LIBRARY,MAX_EXERCISES,letterOf,minutesText,minutesToSeconds,newExercise,parseNumber,usesMinutes} from '@appfactory/training';
import type {PlanExercise,Workout} from '@appfactory/training';
import {Button,Card,Chips,Empty,Field,Icon,IconButton,Page,Plate,Sheet,Stepper,Txt,errorText,useDialog} from '../ui';
import {useLeaveGuard,useNav} from '../nav';
import {useStore} from '../store';
import {useTheme} from '../theme';
import {planLine,restLabel} from '../format';
import {ExerciseFigure,MovingFigure} from '../Figure';

export function WorkoutEditor({index}:{index:number}){
  const {student,updateStudent,active}=useStore();const {back,leave}=useNav();const show=useDialog();const t=useTheme();
  const saved=student?.workouts[index];
  const [draft,setDraft]=useState<Workout|undefined>(saved);
  const [picking,setPicking]=useState(false);const [editing,setEditing]=useState<PlanExercise|null>(null);const [busy,setBusy]=useState(false);
  const dirty=!!saved&&JSON.stringify(draft)!==JSON.stringify(saved);
  useLeaveGuard(dirty,()=>show({title:'Sair sem salvar?',text:'As mudanças neste treino serão perdidas.',confirm:'Descartar mudanças',cancel:'Continuar editando',danger:true,onConfirm:leave}));
  if(!saved||!draft)return null;
  const letter=letterOf(index),list=draft.exercises;
  const setList=(exercises:PlanExercise[])=>setDraft({...draft,exercises});
  const move=(i:number,by:number)=>{const next=[...list];const [x]=next.splice(i,1);next.splice(i+by,0,x!);setList(next);};
  async function save(){
    if(busy)return;setBusy(true);
    try{await updateStudent(s=>({...s,workouts:s.workouts.map(w=>w.id===saved!.id?{...draft!,name:draft!.name.trim()||'Treino '+letter}:w)}));leave();}
    catch(e){show({title:'Não foi possível salvar',text:errorText(e)});setBusy(false);}
  }
  const remove=()=>show({title:`Excluir o treino ${letter}?`,text:'Os treinos já feitos continuam no histórico. As letras seguintes são reorganizadas.',confirm:'Excluir treino',danger:true,onConfirm:()=>{updateStudent(s=>({...s,workouts:s.workouts.filter(w=>w.id!==saved!.id)})).then(leave).catch(e=>show({title:'Não foi possível excluir',text:errorText(e)}));}});
  return <Page title={'Treino '+letter} onBack={back} right={<IconButton name="trash-outline" label="Excluir treino" onPress={remove}/>} footer={<Button title="Salvar treino" disabled={busy||!dirty} onPress={()=>void save()}/>}>
    <View style={{flexDirection:'row',gap:16,alignItems:'flex-end'}}><Plate letter={letter} size={60}/><View style={{flex:1}}><Field label="Nome do treino" value={draft.name} onChangeText={name=>setDraft({...draft,name})} maxLength={80} placeholder="Ex.: Peito e tríceps"/></View></View>
    {active?.workoutId===saved.id&&<Txt v="small" muted>Este treino está em andamento. As mudanças valem a partir do próximo.</Txt>}
    {list.length===0&&<Empty icon="add-circle-outline" title="Nenhum exercício ainda" text="Escolha na lista ou crie um exercício com o nome que vocês usam."/>}
    {list.map((e,i)=><Card key={e.id} style={{padding:6,paddingLeft:10,flexDirection:'row',alignItems:'center',gap:0}}>
      <Pressable accessibilityRole="button" accessibilityLabel={'Editar '+e.name} onPress={()=>setEditing(e)} style={{flex:1,paddingVertical:6,gap:12,flexDirection:'row',alignItems:'center'}}><ExerciseFigure name={e.name} group={e.group}/><View style={{flex:1,gap:2}}><Txt v="strong">{e.name}</Txt><Txt v="small" muted>{planLine(e)}{e.rest?' · descanso '+restLabel(e.rest):''}</Txt>{e.note!==''&&<Txt v="small" muted lines={1}>{e.note}</Txt>}</View></Pressable>
      <IconButton name="chevron-up" label={`Subir ${e.name}`} disabled={i===0} onPress={()=>move(i,-1)}/>
      <IconButton name="chevron-down" label={`Descer ${e.name}`} disabled={i===list.length-1} onPress={()=>move(i,1)}/>
    </Card>)}
    {list.length<MAX_EXERCISES&&<Button title="Adicionar exercício" kind="secondary" icon="add" onPress={()=>setPicking(true)}/>}
    {picking&&<Picker used={list.map(e=>e.name)} onClose={()=>setPicking(false)} onPick={e=>{setList([...list,e]);setPicking(false);setEditing(e);}}/>}
    {editing&&<ExerciseSheet value={editing} onClose={()=>setEditing(null)} onSave={e=>{setList(list.map(x=>x.id===e.id?e:x));setEditing(null);}} onRemove={()=>{setList(list.filter(x=>x.id!==editing.id));setEditing(null);}}/>}
  </Page>;
}
const plain=(s:string)=>s.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function Picker({used,onPick,onClose}:{used:string[];onPick:(e:PlanExercise)=>void;onClose:()=>void}){
  const t=useTheme();const [query,setQuery]=useState('');const [group,setGroup]=useState(LIBRARY[0]!.group);
  const q=plain(query.trim());
  const found=q?LIBRARY.flatMap(g=>g.names.filter(n=>plain(n).includes(q)).map(name=>({name,group:g.group}))):LIBRARY.find(g=>g.group===group)!.names.map(name=>({name,group}));
  const exact=found.some(f=>plain(f.name)===q);
  return <Sheet title="Adicionar exercício" onClose={onClose}>
    <Field label="Buscar ou criar" value={query} onChangeText={setQuery} maxLength={80} placeholder="Ex.: supino" autoCorrect={false}/>
    {(!q||!exact)&&<Chips items={LIBRARY.map(g=>({id:g.group,label:g.group}))} value={group} onChange={setGroup}/>}
    {q!==''&&!exact&&<Button title={`Criar "${query.trim()}" em ${group}`} kind="secondary" icon="add" onPress={()=>onPick(newExercise(query.trim(),group))}/>}
    <View>{found.map(f=><Pressable key={f.name} accessibilityRole="button" accessibilityLabel={f.name} onPress={()=>onPick(newExercise(f.name,f.group))} style={({pressed})=>({minHeight:52,paddingVertical:8,gap:14,flexDirection:'row',alignItems:'center',borderBottomWidth:1,borderColor:t.border,opacity:pressed?.5:1})}>
      <ExerciseFigure name={f.name} group={f.group} size={64}/><Txt style={{flex:1}}>{f.name}</Txt>{q!==''&&<Txt v="small" muted>{f.group}</Txt>}{used.includes(f.name)?<Txt v="small" muted>já está no treino</Txt>:<Icon name="add" color={t.muted}/>}
    </Pressable>)}</View>
  </Sheet>;
}
function ExerciseSheet({value,onSave,onRemove,onClose}:{value:PlanExercise;onSave:(e:PlanExercise)=>void;onRemove:()=>void;onClose:()=>void}){
  const [e,setE]=useState(()=>usesMinutes(value)&&/^\d+$/.test(value.reps)?{...value,reps:minutesText(Number(value.reps))}:value);const minutes=usesMinutes(e);const [load,setLoad]=useState(value.load===null?'':String(value.load).replace('.',','));const [errors,setErrors]=useState<{load?:string;reps?:string}>({});
  function save(){
    let kg:number|null=null;const next:typeof errors={};
    if(!minutes)try{kg=parseNumber(load,1500);}catch(x){next.load=errorText(x);}
    let reps=e.reps.trim();
    if(!/\d/.test(reps))next.reps='Informe um número.';else if(minutes){try{const total=minutesToSeconds(reps);if(total>0)reps=String(total);else next.reps='Informe um tempo maior que zero.';}catch(x){next.reps=errorText(x);}}else if(e.timed&&!/^\d+$/.test(reps))next.reps='Use só o número de segundos.';
    setErrors(next);if(!next.load&&!next.reps)onSave({...e,reps,load:kg,note:e.note.trim()});
  }
  return <Sheet title={value.name} onClose={onClose} footer={<Button title="Pronto" onPress={save}/>}>
    <View style={{alignItems:'center'}}><MovingFigure name={value.name} group={value.group} size={168}/></View>
    <Stepper label="Séries" value={e.sets} min={1} max={12} onChange={sets=>setE({...e,sets})}/>
    <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',minHeight:48}}><Txt v="strong">Contar por tempo</Txt><Switch accessibilityLabel="Contar por tempo" value={e.timed} onValueChange={timed=>setE({...e,timed,reps:!timed?'10-12':e.group==='Cardio'?'10':'30'})}/></View>
    <View style={{flexDirection:'row',gap:12}}>
      <View style={{flex:1}}><Field label={e.timed?'Tempo':'Repetições'} suffix={minutes?'min':e.timed?'s':undefined} keyboardType={minutes?'decimal-pad':e.timed?'number-pad':'numbers-and-punctuation'} value={e.reps} maxLength={12} error={errors.reps} onChangeText={reps=>{setE({...e,reps});setErrors({...errors,reps:undefined});}}/></View>
      {!minutes&&<View style={{flex:1}}><Field label="Carga inicial" suffix="kg" keyboardType="decimal-pad" value={load} maxLength={7} placeholder="Opcional" error={errors.load} onChangeText={setLoad}/></View>}
    </View>
    <Stepper label="Descanso" value={e.rest} min={0} max={300} step={15} format={restLabel} onChange={rest=>setE({...e,rest})}/>
    <Field label="Observação" value={e.note} maxLength={300} multiline placeholder="Ex.: descer devagar, banco na posição 4" onChangeText={note=>setE({...e,note})}/>
    <Button title="Tirar do treino" kind="secondary" icon="trash-outline" onPress={onRemove}/>
  </Sheet>;
}
