import React,{useEffect,useRef,useState} from 'react';
import {BackHandler,Pressable,ScrollView,StatusBar,Text,View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {applyPlan,newId,templateAB} from '@appfactory/training';
import {authorize} from '@appfactory/training/consent';
import type {PlanPayload,Workout} from '@appfactory/training';
import {Button,Card,Field,Icon,Page,Plate,Stepper,Txt,errorText,useDialog} from '../ui';
import type {IconName} from '../ui';
import {MovingFigure} from '../Figure';
import {LogoMark,Wordmark} from '../Logo';
import {useNav} from '../nav';
import {useReminders} from '../reminders';
import {useStore} from '../store';
import {BRAND,NightArea,useTheme} from '../theme';
import {WEEKDAYS,plural,timeLabel} from '../format';
import {ReceiveSheet} from './Exchange';

type Step='intro'|'role'|'name'|'plan'|'days'|'coach';
type Start='receive'|'template'|'blank';
const GOALS=['Ganhar massa','Emagrecer','Ganhar força','Condicionamento','Saúde'];
const DAYS=['segunda','terça','quarta','quinta','sexta','sábado','domingo'];

export function Welcome(){
  const [step,setStep]=useState<Step>('intro');const [solo,setSolo]=useState(true);
  const [name,setName]=useState('');const [goal,setGoal]=useState('');
  const [start,setStart]=useState<Start|null>(null);const [received,setReceived]=useState<PlanPayload|null>(null);
  const [days,setDays]=useState<number[]>([]);const [time,setTime]=useState(18*60);const [busy,setBusy]=useState(false);
  const {setMode}=useStore();const {push}=useNav();const {change}=useReminders();const show=useDialog();
  const before:Record<Step,Step|null>={intro:null,role:'intro',name:'role',plan:'name',days:'plan',coach:'name'};
  const back=()=>{const to=before[step];if(!to||busy)return false;setStep(to);return true;};
  const backRef=useRef(back);backRef.current=back;
  useEffect(()=>{const sub=BackHandler.addEventListener('hardwareBackPress',()=>backRef.current());return()=>sub.remove();},[]);

  // Nada é gravado antes do fim: dá para voltar e mudar qualquer resposta.
  async function finishStudent(withDays:boolean){
    if(busy)return;setBusy(true);
    const workouts:Workout[]=start==='template'?templateAB():start==='blank'?[{id:newId(),name:'Treino A',exercises:[]}]:[];
    try{
      await setMode('solo',name,s=>{const me={...s,goal:goal||s.goal,workouts};
        // O código só chega aqui com medidas se a pessoa autorizou ao receber.
        return start==='receive'&&received?{...applyPlan(received.measures.length?authorize(me,'self'):me,received),goal:goal||received.goal}:me;});
      if(start==='blank')push({name:'workout',index:0});
    }catch(e){show({title:'Não foi possível salvar',text:errorText(e)});setBusy(false);return;}
    // O treino já está salvo; se o lembrete falhar, dá para escolher de novo em Ajustes.
    await change(withDays&&days.length?{days,time}:{}).catch(()=>{});
  }
  async function finishCoach(add:boolean){
    if(busy)return;setBusy(true);
    try{await setMode('coach',name);if(add)push({name:'profile',create:true});}catch(e){show({title:'Não foi possível salvar',text:errorText(e)});setBusy(false);}
  }
  const goBack=()=>{back();};
  if(step==='intro')return <NightArea value={true}><Intro onDone={()=>setStep('role')}/></NightArea>;
  if(step==='role')return <Page onBack={goBack}>
    <Txt v="title">Como você vai usar o app?</Txt>
    <Choice icon="person" title="Vou treinar" text="Acompanhe seu treino, com ou sem professor." onPress={()=>{setSolo(true);setStep('name');}}/>
    <Choice icon="people" title="Sou professor ou academia" text="Cadastre alunos, registre medidas e monte os treinos." onPress={()=>{setSolo(false);setStep('name');}}/>
    <Txt muted>Dá para trocar depois, em Ajustes.</Txt>
  </Page>;
  if(step==='name')return <Page onBack={goBack} right={solo?<Progress at={1}/>:undefined} footer={<Button title="Continuar" disabled={!name.trim()} onPress={()=>setStep(solo?'plan':'coach')}/>}>
    <Txt v="title">{solo?'Como você se chama?':'Quem vai montar os treinos?'}</Txt>
    <Field label={solo?'Seu nome':'Seu nome ou o da academia'} value={name} onChangeText={setName} maxLength={80} autoFocus={!name} autoCapitalize="words" returnKeyType="done"/>
    {solo&&<View style={{gap:12}}><Txt v="strong">Qual é seu objetivo? (opcional)</Txt><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{GOALS.map(g=><Pill key={g} label={g} on={goal===g} onPress={()=>setGoal(goal===g?'':g)}/>)}</View></View>}
    <Txt muted>O app funciona sem internet.</Txt>
  </Page>;
  if(step==='coach')return <Page onBack={goBack} footer={<><Button title="Cadastrar primeiro aluno" icon="person-add" disabled={busy} onPress={()=>void finishCoach(true)}/><Button title="Ver o app antes" kind="secondary" disabled={busy} onPress={()=>void finishCoach(false)}/></>}>
    <Txt v="title">Do cadastro ao treino em três passos</Txt>
    <Guide icon="body" title="Cadastre e meça" text="Nome, objetivo, peso e circunferências."/>
    <Guide icon="barbell" title="Monte os treinos A e B" text="Comece pelo modelo pronto e ajuste para cada aluno."/>
    <Guide icon="paper-plane" title="Envie para o celular do aluno" text="Ele recebe por WhatsApp e devolve a evolução para você."/>
  </Page>;
  if(step==='plan')return <PlanStep start={start} received={received} onBack={goBack} onPick={setStart} onReceive={p=>{setReceived(p);setStart('receive');}} onNext={()=>setStep('days')}/>;
  return <Page onBack={goBack} right={<Progress at={3}/>} footer={<><Button title={days.length?'Ativar lembretes e começar':'Escolha os dias'} disabled={busy||!days.length} onPress={()=>void finishStudent(true)}/><Button title="Começar sem lembretes" kind="secondary" disabled={busy} onPress={()=>void finishStudent(false)}/></>}>
    <Txt v="title">Em quais dias você treina?</Txt>
    <Txt muted>No dia escolhido, o app avisa qual é o treino. Se você já treinou, ele não toca.</Txt>
    <View style={{flexDirection:'row',justifyContent:'space-between'}}>{WEEKDAYS.map((w,d)=>{const on=days.includes(d);return <DayButton key={d} letter={w} label={DAYS[d]!} on={on} onPress={()=>setDays(on?days.filter(x=>x!==d):[...days,d].sort())}/>;})}</View>
    <Card><Stepper label="Horário" value={time} min={0} max={1410} step={30} format={timeLabel} onChange={setTime}/></Card>
  </Page>;
}

function PlanStep({start,received,onBack,onPick,onReceive,onNext}:{start:Start|null;received:PlanPayload|null;onBack:()=>void;onPick:(s:Start)=>void;onReceive:(p:PlanPayload)=>void;onNext:()=>void}){
  const [open,setOpen]=useState(false);
  return <Page onBack={onBack} right={<Progress at={2}/>} footer={<Button title="Continuar" disabled={!start} onPress={onNext}/>}>
    <Txt v="title">Como quer começar?</Txt>
    <Choice icon="download" title="Receber do meu professor" text={start==='receive'&&received?`${plural(received.workouts.length,'treino recebido','treinos recebidos')}.`:'Cole a mensagem que ele enviou.'} on={start==='receive'} onPress={()=>setOpen(true)}/>
    <Choice icon="copy" title="Usar o modelo A e B" text="Dois treinos prontos, para você ajustar." on={start==='template'} onPress={()=>onPick('template')}/>
    <Choice icon="create" title="Montar do zero" text="Escolha os exercícios agora." on={start==='blank'} onPress={()=>onPick('blank')}/>
    {start==='template'&&<Txt v="small" muted>O modelo é uma sugestão. Antes de começar, converse com um profissional de educação física.</Txt>}
    {open&&<ReceiveSheet onClose={()=>setOpen(false)} onPlan={onReceive}/>}
  </Page>;
}

const SLIDES=[
  {title:'Sua ficha de treino, agora no celular',text:'Chega de papel. Seus treinos A e B ficam sempre com você.'},
  {title:'Abra o app e treine',text:'Ele mostra o treino do dia, o movimento de cada exercício e a carga da última vez.'},
  {title:'Veja sua evolução',text:'Cargas, medidas e frequência em gráficos simples, treino após treino.'},
];
function Intro({onDone}:{onDone:()=>void}){
  const t=useTheme();const inset=useSafeAreaInsets();
  const [size,setSize]=useState({w:0,h:0});const [at,setAt]=useState(0);const pager=useRef<ScrollView>(null);const last=at===SLIDES.length-1;
  const small=size.h<440,art=Math.min(260,Math.max(110,size.h*(small?.36:.42)));
  const next=()=>{if(last)onDone();else{pager.current?.scrollTo({x:size.w*(at+1),animated:true});}};
  return <View style={{flex:1,backgroundColor:BRAND.ink,paddingTop:inset.top,paddingBottom:inset.bottom,paddingLeft:inset.left,paddingRight:inset.right}}>
    <StatusBar barStyle="light-content"/>
    <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingLeft:24,paddingRight:12,minHeight:64}}>
      <Wordmark/>
      <Pressable accessibilityRole="button" accessibilityLabel="Pular apresentação" onPress={onDone} style={{minHeight:48,minWidth:64,alignItems:'center',justifyContent:'center'}}><Txt style={{fontWeight:'600'}}>Pular</Txt></Pressable>
    </View>
    <View style={{flex:1}} onLayout={e=>setSize({w:e.nativeEvent.layout.width,h:e.nativeEvent.layout.height})}>
      {size.w>0&&<ScrollView key={size.w} ref={pager} horizontal pagingEnabled showsHorizontalScrollIndicator={false} contentOffset={{x:size.w*at,y:0}} scrollEventThrottle={32} onScroll={e=>setAt(Math.round(e.nativeEvent.contentOffset.x/size.w))}>
        {SLIDES.map((s,i)=><ScrollView key={i} style={{width:size.w}} contentContainerStyle={{minHeight:size.h,paddingHorizontal:28,paddingVertical:small?4:16,gap:small?14:28,justifyContent:'center'}} accessibilityElementsHidden={i!==at} importantForAccessibility={i===at?'auto':'no-hide-descendants'}>
          <View style={{height:art,alignItems:'center',justifyContent:'center'}}>{i===0?<PlatesArt size={art}/>:i===1?<MovingFigure name="Puxada frontal" group="Costas" size={art}/>:<GrowthArt size={art}/>}</View>
          <View style={{gap:10,maxWidth:520,width:'100%',alignSelf:'center'}}><Txt v="title" style={small?{fontSize:34,lineHeight:36}:{fontSize:44,lineHeight:46}}>{s.title}</Txt><Txt muted style={small?undefined:{fontSize:18,lineHeight:26}}>{s.text}</Txt></View>
        </ScrollView>)}
      </ScrollView>}
    </View>
    <View style={{paddingHorizontal:24,paddingBottom:20,paddingTop:8,gap:18,maxWidth:568,width:'100%',alignSelf:'center'}}>
      <View accessible accessibilityLabel={`Tela ${at+1} de ${SLIDES.length}`} style={{flexDirection:'row',gap:8,justifyContent:'center'}}>{SLIDES.map((_,i)=><View key={i} style={{width:i===at?28:8,height:8,borderRadius:4,backgroundColor:i===at?BRAND.fill:t.border}}/>)}</View>
      <Button title={last?'Começar':'Continuar'} fill={BRAND.fill} ink={BRAND.ink} onPress={next}/>
    </View>
  </View>;
}
function PlatesArt({size}:{size:number}){
  const p=size*.44;
  return <View style={{alignItems:'center',gap:size*.05}}><LogoMark size={size*.5}/><View style={{flexDirection:'row',alignItems:'center'}}><Plate letter="A" size={p}/><View style={{width:size*.12,height:8,backgroundColor:'#59616D'}}/><Plate letter="B" size={p}/></View></View>;
}
function GrowthArt({size}:{size:number}){
  return <View style={{flexDirection:'row',alignItems:'flex-end',gap:size*.05,height:size*.9}}>{[.3,.38,.52,.66,.8,1].map((h,i)=><View key={i} style={{width:size*.13,height:size*.9*h,borderRadius:8,backgroundColor:i===5?BRAND.fill:'#363C45'}}/>)}</View>;
}

function Progress({at}:{at:number}){const t=useTheme();return <View accessible accessibilityLabel={`Passo ${at} de 3`} style={{flexDirection:'row',gap:6,paddingRight:12}}>{[1,2,3].map(i=><View key={i} style={{width:22,height:6,borderRadius:3,backgroundColor:i<=at?t.text:t.border}}/>)}</View>;}
function Choice({icon,title,text,on,onPress}:{icon:IconName;title:string;text:string;on?:boolean;onPress:()=>void}){
  const t=useTheme();
  return <Card label={title} onPress={onPress} style={{flexDirection:'row',alignItems:'center',gap:16,borderWidth:2,borderColor:on?t.text:t.surface}}><Icon name={icon} size={28}/><View style={{flex:1,gap:2}}><Txt v="strong">{title}</Txt><Txt v="small" muted>{text}</Txt></View><Icon name={on===undefined?'chevron-forward':on?'checkmark-circle':'ellipse-outline'} color={on?t.text:t.muted}/></Card>;
}
function Guide({icon,title,text}:{icon:IconName;title:string;text:string}){
  const t=useTheme();
  return <View style={{flexDirection:'row',gap:16,alignItems:'center'}}><View style={{width:56,height:56,borderRadius:28,backgroundColor:BRAND.ink,borderWidth:t.dark?1:0,borderColor:t.border,alignItems:'center',justifyContent:'center'}}><Icon name={icon} size={26} color={BRAND.fill}/></View><View style={{flex:1,gap:2}}><Txt v="heading">{title}</Txt><Txt muted>{text}</Txt></View></View>;
}
function Pill({label,on,onPress}:{label:string;on:boolean;onPress:()=>void}){const t=useTheme();return <Pressable accessibilityRole="button" accessibilityState={{selected:on}} onPress={onPress} style={{minHeight:48,justifyContent:'center',paddingHorizontal:18,borderRadius:24,backgroundColor:on?t.action:t.sunken}}><Text style={{fontSize:15,fontWeight:'600',color:on?t.onAction:t.text}}>{label}</Text></Pressable>;}
export function DayButton({letter,label,on,onPress}:{letter:string;label:string;on:boolean;onPress:()=>void}){const t=useTheme();return <Pressable accessibilityRole="checkbox" aria-checked={on} accessibilityLabel={label} onPress={onPress} hitSlop={4} style={{width:'13%',maxWidth:48,minHeight:48,borderRadius:24,alignItems:'center',justifyContent:'center',backgroundColor:on?t.action:t.sunken}}><Text maxFontSizeMultiplier={1.3} style={{fontWeight:'700',fontSize:16,color:on?t.onAction:t.text}}>{letter}</Text></Pressable>;}
