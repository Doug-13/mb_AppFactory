import React,{useEffect,useRef,useState} from 'react';
import {Animated,BackHandler,Image,Platform,Pressable,ScrollView,StatusBar,StyleSheet,Text,View,useWindowDimensions} from 'react-native';
import type {ImageSourcePropType} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg,{Defs,LinearGradient,Rect,Stop} from 'react-native-svg';
import {applyPlan,newId,templateAB} from '@appfactory/training';
import {authorize} from '@appfactory/training/consent';
import type {PlanPayload,Workout} from '@appfactory/training';
import {Button,Card,Field,Icon,Page,Plate,Stepper,Txt,errorText,useDialog} from '../ui';
import type {IconName} from '../ui';
import {Wordmark} from '../Logo';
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
    <Choice photo={PHOTOS.student} icon="person" title="Vou treinar" text="Acompanhe seu treino, com ou sem professor." onPress={()=>{setSolo(true);setStep('name');}}/>
    <Choice photo={PHOTOS.coach} icon="people" title="Sou professor ou academia" text="Cadastre alunos, registre medidas e monte os treinos." onPress={()=>{setSolo(false);setStep('name');}}/>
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

// Origem e licença de cada foto: docs/FOTOS.md.
const PHOTOS={
  plan:require('../../assets/fotos/ficha.jpg') as ImageSourcePropType,
  train:require('../../assets/fotos/treino.jpg') as ImageSourcePropType,
  growth:require('../../assets/fotos/evolucao.jpg') as ImageSourcePropType,
  student:require('../../assets/fotos/aluno.jpg') as ImageSourcePropType,
  coach:require('../../assets/fotos/professor.jpg') as ImageSourcePropType,
};
const SLIDES=[
  {photo:PHOTOS.plan,title:'Sua ficha de treino, agora no celular',text:'Chega de papel. Seus treinos A e B ficam sempre com você.'},
  {photo:PHOTOS.train,title:'Abra o app e treine',text:'Ele mostra o treino do dia, o movimento de cada exercício e a carga da última vez.'},
  {photo:PHOTOS.growth,title:'Veja sua evolução',text:'Cargas, medidas e frequência em gráficos simples, treino após treino.'},
];
function Intro({onDone}:{onDone:()=>void}){
  const t=useTheme();const inset=useSafeAreaInsets();const win=useWindowDimensions();
  const [size,setSize]=useState({w:0,h:0});const [at,setAt]=useState(0);const pager=useRef<ScrollView>(null);const last=at===SLIDES.length-1;
  const x=useRef(new Animated.Value(0)).current;
  // Deitado, a foto fica à direita e o texto à esquerda.
  const wide=win.width>win.height,half=wide?'50%':'100%',small=size.h<440;
  const next=()=>{if(last)onDone();else{pager.current?.scrollTo({x:size.w*(at+1),animated:true});}};
  return <View style={{flex:1,backgroundColor:BRAND.ink}}>
    <StatusBar barStyle="light-content"/>
    <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={wide?{position:'absolute',top:0,bottom:0,right:0,width:'50%'}:{position:'absolute',top:0,left:0,right:0,height:'70%'}}>
      {size.w>0&&SLIDES.map((s,i)=><Animated.Image key={i} source={s.photo} resizeMode="cover" fadeDuration={0} style={[StyleSheet.absoluteFill,{width:'100%',height:'100%',opacity:i===0?1:x.interpolate({inputRange:[size.w*(i-1),size.w*i],outputRange:[0,1],extrapolate:'clamp'})}]}/>)}
      <Fade wide={wide}/>
    </View>
    <View style={{flex:1,paddingTop:inset.top,paddingBottom:inset.bottom,paddingLeft:inset.left,paddingRight:inset.right}}>
      <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingLeft:24,paddingRight:12,minHeight:64}}>
        <Wordmark/>
        <Pressable accessibilityRole="button" accessibilityLabel="Pular apresentação" onPress={onDone} style={{minHeight:48,minWidth:64,alignItems:'center',justifyContent:'center'}}><Txt style={{fontWeight:'600'}}>Pular</Txt></Pressable>
      </View>
      <View style={{flex:1}} onLayout={e=>setSize({w:e.nativeEvent.layout.width,h:e.nativeEvent.layout.height})}>
        {size.w>0&&<Animated.ScrollView key={size.w} ref={pager} horizontal pagingEnabled showsHorizontalScrollIndicator={false} contentOffset={{x:size.w*at,y:0}} scrollEventThrottle={16} onScroll={Animated.event([{nativeEvent:{contentOffset:{x}}}],{useNativeDriver:Platform.OS!=='web',listener:(e:{nativeEvent:{contentOffset:{x:number}}})=>setAt(Math.round(e.nativeEvent.contentOffset.x/size.w))})}>
          {SLIDES.map((s,i)=><ScrollView key={i} style={{width:size.w}} contentContainerStyle={{minHeight:size.h,paddingHorizontal:24,paddingVertical:small?4:16,justifyContent:wide?'center':'flex-end'}} accessibilityElementsHidden={i!==at} importantForAccessibility={i===at?'auto':'no-hide-descendants'}>
            <View style={{width:half,paddingRight:wide?24:0}}><View style={{gap:small?8:12,maxWidth:520,width:'100%',alignSelf:wide?'flex-start':'center'}}>
              {!small&&<Piece at={i}/>}
              <Txt v="title" style={small?{fontSize:34,lineHeight:36}:{fontSize:44,lineHeight:46}}>{s.title}</Txt>
              <Txt color="#C9CFD8" style={small?undefined:{fontSize:18,lineHeight:26}}>{s.text}</Txt>
            </View></View>
          </ScrollView>)}
        </Animated.ScrollView>}
      </View>
      <View style={{width:half,paddingHorizontal:24,paddingBottom:20,paddingTop:8}}><View style={{gap:18,maxWidth:520,width:'100%',alignSelf:wide?'flex-start':'center'}}>
        <View accessible accessibilityLabel={`Tela ${at+1} de ${SLIDES.length}`} style={{flexDirection:'row',gap:8}}>{SLIDES.map((_,i)=><View key={i} style={{width:i===at?28:8,height:8,borderRadius:4,backgroundColor:i===at?BRAND.fill:t.muted}}/>)}</View>
        <Button title={last?'Começar':'Continuar'} fill={BRAND.fill} ink={BRAND.ink} onPress={next}/>
      </View></View>
    </View>
  </View>;
}
/** A foto escurece até a cor do fundo, para o texto ter sempre contraste. No Android, offset precisa ser número. */
function Fade({wide}:{wide:boolean}){
  return <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
    <Defs>
      <LinearGradient id="topo" x1="0" y1="0" x2="0" y2="1"><Stop offset={0} stopColor={BRAND.ink} stopOpacity={.8}/><Stop offset={.24} stopColor={BRAND.ink} stopOpacity={0}/></LinearGradient>
      <LinearGradient id="fundo" x1="0" y1="0" x2={wide?'1':'0'} y2={wide?'0':'1'}><Stop offset={wide?0:.42} stopColor={BRAND.ink} stopOpacity={wide?1:0}/><Stop offset={wide?.4:.78} stopColor={BRAND.ink} stopOpacity={wide?0:.86}/><Stop offset={1} stopColor={BRAND.ink} stopOpacity={wide?0:1}/></LinearGradient>
    </Defs>
    <Rect width="100%" height="100%" fill="url(#topo)"/><Rect width="100%" height="100%" fill="url(#fundo)"/>
  </Svg>;
}
/** Um pedaço do app sobre cada foto: as anilhas dos treinos, um exercício e o gráfico. */
function Piece({at}:{at:number}){
  return <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{height:56,flexDirection:'row',alignItems:'center'}}>
    {at===0?<><Plate letter="A" size={56}/><View style={{width:16,height:6,backgroundColor:'#A9B1BD'}}/><Plate letter="B" size={56}/></>
    :at===1?<View style={{flexDirection:'row',alignItems:'center',gap:14,height:56,paddingHorizontal:16,borderRadius:16,backgroundColor:'#1D2126'}}><Icon name="checkmark-circle" size={26} color={BRAND.fill}/><Txt v="strong">Rosca alternada</Txt><Txt v="number" color={BRAND.fill}>12 x 14 kg</Txt></View>
    :<View style={{flexDirection:'row',alignItems:'flex-end',gap:6,height:56}}>{[.3,.38,.52,.66,.8,1].map((h,i)=><View key={i} style={{width:16,height:56*h,borderRadius:4,backgroundColor:i===5?BRAND.fill:'#7A828E'}}/>)}</View>}
  </View>;
}

function Progress({at}:{at:number}){const t=useTheme();return <View accessible accessibilityLabel={`Passo ${at} de 3`} style={{flexDirection:'row',gap:6,paddingRight:12}}>{[1,2,3].map(i=><View key={i} style={{width:22,height:6,borderRadius:3,backgroundColor:i<=at?t.text:t.border}}/>)}</View>;}
function Choice({icon,title,text,on,photo,onPress}:{icon:IconName;title:string;text:string;on?:boolean;photo?:ImageSourcePropType;onPress:()=>void}){
  const t=useTheme();const row={flexDirection:'row',alignItems:'center',gap:16} as const;
  const body=<><Icon name={icon} size={28}/><View style={{flex:1,gap:2}}><Txt v="strong">{title}</Txt><Txt v="small" muted>{text}</Txt></View><Icon name={on===undefined?'chevron-forward':on?'checkmark-circle':'ellipse-outline'} color={on?t.text:t.muted}/></>;
  if(photo)return <Card label={title} onPress={onPress} style={{padding:0,gap:0,overflow:'hidden'}}><Image source={photo} resizeMode="cover" fadeDuration={0} accessible={false} style={{width:'100%',height:150}}/><View style={[row,{padding:18}]}>{body}</View></Card>;
  return <Card label={title} onPress={onPress} style={[row,{borderWidth:2,borderColor:on?t.text:t.surface}]}>{body}</Card>;
}
function Guide({icon,title,text}:{icon:IconName;title:string;text:string}){
  const t=useTheme();
  return <View style={{flexDirection:'row',gap:16,alignItems:'center'}}><View style={{width:56,height:56,borderRadius:28,backgroundColor:BRAND.ink,borderWidth:t.dark?1:0,borderColor:t.border,alignItems:'center',justifyContent:'center'}}><Icon name={icon} size={26} color={BRAND.fill}/></View><View style={{flex:1,gap:2}}><Txt v="heading">{title}</Txt><Txt muted>{text}</Txt></View></View>;
}
function Pill({label,on,onPress}:{label:string;on:boolean;onPress:()=>void}){const t=useTheme();return <Pressable accessibilityRole="button" accessibilityState={{selected:on}} onPress={onPress} style={{minHeight:48,justifyContent:'center',paddingHorizontal:18,borderRadius:24,backgroundColor:on?t.action:t.sunken}}><Text style={{fontSize:15,fontWeight:'600',color:on?t.onAction:t.text}}>{label}</Text></Pressable>;}
export function DayButton({letter,label,on,onPress}:{letter:string;label:string;on:boolean;onPress:()=>void}){const t=useTheme();return <Pressable accessibilityRole="checkbox" aria-checked={on} accessibilityLabel={label} onPress={onPress} hitSlop={4} style={{width:'13%',maxWidth:48,minHeight:48,borderRadius:24,alignItems:'center',justifyContent:'center',backgroundColor:on?t.action:t.sunken}}><Text maxFontSizeMultiplier={1.3} style={{fontWeight:'700',fontSize:16,color:on?t.onAction:t.text}}>{letter}</Text></Pressable>;}
