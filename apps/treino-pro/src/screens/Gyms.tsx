import React,{useState} from 'react';
import {ActivityIndicator,Pressable,Switch,View} from 'react-native';
import {AccountPanel,useAccount} from '@appfactory/account';
import {gymErrorText,isGymCode,normalizeGymCode,showGymCode} from '@appfactory/training/gym';
import {Button,Card,Empty,Field,Icon,Page,Sheet,Txt,useDialog} from '../ui';
import {accountKit} from '../accountKit';
import {useGymCall,useGymData} from '../gyms';
import type {MyGyms,TrainingGym} from '../gyms';
import {useNav} from '../nav';
import {useStore} from '../store';
import {useTheme} from '../theme';
import {plural} from '../format';

export function Loading({error,onRetry}:{error:string;onRetry:()=>void}){
  const t=useTheme();
  return error?<><Txt>{error}</Txt><Button title="Tentar de novo" kind="secondary" onPress={onRetry}/></>:<View style={{padding:32}}><ActivityIndicator size="large" color={t.text}/></View>;
}
export function GymCard(){
  const {push}=useNav();const {enabled}=useAccount();const {index}=useStore();const t=useTheme();
  if(!enabled)return null;
  return <Card label="Academia" onPress={()=>push({name:'gyms'})} style={{flexDirection:'row',alignItems:'center'}}><View style={{flex:1,gap:2}}><Txt v="heading">Academia</Txt><Txt v="small" muted>{index.mode==='coach'?'Cadastrar a academia, a equipe e os alunos vinculados':'Vincular seu treino a uma academia, se quiser'}</Txt></View><Icon name="chevron-forward" color={t.muted}/></Card>;
}

/** Academias em que a pessoa treina e em que trabalha. Tudo aqui é opcional. */
export function Gyms(){
  const {back,push}=useNav();const {status}=useAccount();const {index}=useStore();const t=useTheme();
  const {data,error,reload}=useGymData<MyGyms>('my_gyms');
  const [sheet,setSheet]=useState<'student'|'staff'|'create'|null>(null);
  const coach=index.mode==='coach';
  if(status!=='signedIn')return <Page title="Academia" onBack={back}>
    <Empty icon="business-outline" title="Entre para usar com uma academia" text="O vínculo fica na sua conta. Sem ele, o app continua funcionando completo."/>
    <Card><AccountPanel kit={accountKit} intro="Seu histórico também fica salvo na conta." dataNote=""/></Card>
  </Page>;
  const training=data&&(!coach||data.training.length>0)&&<View key="training" style={{gap:12}}>
    <Txt v="heading">Onde eu treino</Txt>
    {data.training.map(g=><Training key={g.id} gym={g} onChange={reload}/>)}
    {!data.training.length&&<Empty icon="business-outline" title="Sem academia vinculada" text="O vínculo é opcional. Com ele, os professores acompanham o que você decidir compartilhar."/>}
    <Button title="Entrar com código" icon="key-outline" kind={data.training.length?'secondary':'primary'} onPress={()=>setSheet('student')}/>
  </View>;
  const working=data&&(coach||data.working.length>0)&&<View key="working" style={{gap:12}}>
    <Txt v="heading">Onde eu trabalho</Txt>
    {data.working.map(g=><Card key={g.id} label={g.name} onPress={g.role==='pending'?undefined:()=>push({name:'gym',id:g.id})} style={{flexDirection:'row',alignItems:'center'}}>
      <View style={{flex:1,gap:2}}><Txt v="strong">{g.name}</Txt><Txt v="small" muted>{g.role==='pending'?'Esperando o responsável aprovar sua entrada':g.requests?plural(g.requests,'pedido para entrar na equipe','pedidos para entrar na equipe'):g.role==='owner'?'Você é o responsável':'Você é professor'}</Txt></View>
      {g.role==='pending'?<CancelRequest gym={g.id} onDone={reload}/>:<Icon name="chevron-forward" color={t.muted}/>}
    </Card>)}
    {!data.working.length&&<Txt muted>Cadastre a sua academia para receber alunos vinculados, ou entre na equipe de uma que já usa o app.</Txt>}
    <Button title="Cadastrar academia" icon="add" kind={data.working.length?'secondary':'primary'} onPress={()=>setSheet('create')}/>
    <Button title="Entrar em uma equipe" icon="people-outline" kind="secondary" onPress={()=>setSheet('staff')}/>
  </View>;
  return <Page title="Academia" onBack={back}>
    {!data?<Loading error={error} onRetry={()=>void reload()}/>:coach?[working,training]:[training,working]}
    {sheet==='create'&&<GymForm onClose={()=>setSheet(null)} onSaved={id=>{setSheet(null);push({name:'gym',id});}}/>}
    {(sheet==='student'||sheet==='staff')&&<JoinSheet staff={sheet==='staff'} onClose={()=>setSheet(null)} onDone={()=>{setSheet(null);void reload();}}/>}
  </Page>;
}

function CancelRequest({gym,onDone}:{gym:string;onDone:()=>Promise<void>}){
  const call=useGymCall();const {user}=useAccount();const show=useDialog();
  return <Pressable accessibilityRole="button" accessibilityLabel="Cancelar pedido" style={{minHeight:48,justifyContent:'center'}} onPress={()=>{call('gym_remove_staff',{gym,user:user?.id}).then(onDone).catch(e=>show({title:'Não foi possível cancelar',text:gymErrorText(e)}));}}><Txt v="strong">Cancelar</Txt></Pressable>;
}

function SharingRow({title,text,value,onChange,disabled}:{title:string;text:string;value:boolean;onChange:(v:boolean)=>void;disabled?:boolean}){
  const t=useTheme();
  return <View style={{flexDirection:'row',alignItems:'center',gap:12}}><View style={{flex:1,gap:2}}><Txt v="strong">{title}</Txt><Txt v="small" muted>{text}</Txt></View>
    <Switch accessibilityLabel={title} value={value} disabled={disabled} onValueChange={onChange} trackColor={{true:t.good,false:t.border}} thumbColor="#FFFFFF"/></View>;
}
const WORKOUTS={title:'Treinos feitos',text:'Datas, exercícios, cargas e repetições, incluindo os anteriores.'};
const MEASURES={title:'Medidas do corpo',text:'Peso, gordura e circunferências, incluindo as anteriores.'};

function Training({gym,onChange}:{gym:TrainingGym;onChange:()=>Promise<void>}){
  const call=useGymCall();const {user}=useAccount();const show=useDialog();const [busy,setBusy]=useState(false);
  async function run(fn:string,args:Record<string,unknown>){
    if(busy)return;setBusy(true);
    try{await call(fn,args);await onChange();}catch(e){show({title:'Não foi possível salvar',text:gymErrorText(e)});}
    setBusy(false);
  }
  const share=(workouts:boolean,measures:boolean)=>void run('gym_share',{gym:gym.id,workouts,measures});
  const leave=()=>show({title:`Sair de ${gym.name}?`,text:'A academia deixa de ver seus dados na hora. Seus treinos e medidas continuam com você.',confirm:'Sair da academia',danger:true,onConfirm:()=>void run('gym_remove_student',{gym:gym.id,user:user?.id})});
  return <Card style={{gap:16}}>
    <View style={{gap:2}}><Txt v="strong">{gym.name}</Txt>{!!gym.city&&<Txt v="small" muted>{gym.city}</Txt>}</View>
    <SharingRow {...WORKOUTS} value={gym.workouts} disabled={busy} onChange={v=>share(v,gym.measures)}/>
    <SharingRow {...MEASURES} value={gym.measures} disabled={busy} onChange={v=>share(gym.workouts,v)}/>
    <Txt v="small" muted>{gym.workouts||gym.measures?'Quem pode ver: '+gym.team.join(', ')+'.':'A academia vê só o seu nome.'}</Txt>
    <Button title="Sair da academia" kind="secondary" disabled={busy} onPress={leave}/>
  </Card>;
}

function JoinSheet({staff,onClose,onDone}:{staff:boolean;onClose:()=>void;onDone:()=>void}){
  const call=useGymCall();const {index}=useStore();const {user}=useAccount();const show=useDialog();
  const [code,setCode]=useState('');const [gym,setGym]=useState<{id:string;name:string;city:string}|null>(null);
  // No modo professor, o nome guardado pode ser o da academia.
  const [name,setName]=useState((index.mode==='solo'&&index.ownerName)||user?.name||'');
  const [workouts,setWorkouts]=useState(false);const [measures,setMeasures]=useState(false);
  const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  async function run(job:()=>Promise<void>){
    if(busy)return;setBusy(true);setError('');
    try{await job();}catch(e){setError(gymErrorText(e));}
    setBusy(false);
  }
  const find=()=>void run(async()=>setGym(await call('gym_preview',{code:normalizeGymCode(code)})));
  const join=()=>void run(async()=>{
    const base={code:normalizeGymCode(code),name:name.trim()};
    if(staff)await call('gym_join_staff',base);else await call('gym_join',{...base,workouts,measures});
    onDone();
    show(staff?{title:'Pedido enviado',text:`O responsável por ${gym!.name} precisa aprovar sua entrada.`}:{title:'Academia vinculada',text:`Você agora faz parte de ${gym!.name}. Dá para mudar o que compartilha ou sair quando quiser.`});
  });
  if(!gym)return <Sheet title={staff?'Entrar em uma equipe':'Entrar com código'} onClose={onClose} footer={<Button title={busy?'Procurando...':'Continuar'} disabled={busy||!isGymCode(code)} onPress={find}/>}>
    <Txt>Peça o código à academia. Você também pode colar aqui a mensagem que ela enviou.</Txt>
    <Field label="Código da academia" value={code} placeholder="Ex.: ABCD-2345" autoCapitalize="characters" autoCorrect={false} autoFocus maxLength={600} error={error||undefined} onChangeText={v=>{setError('');setCode(v.length>9&&isGymCode(v)?showGymCode(normalizeGymCode(v)):v);}} onSubmitEditing={()=>{if(isGymCode(code))find();}}/>
  </Sheet>;
  return <Sheet title={gym.name} onClose={onClose} footer={<><Button title={busy?'Aguarde...':staff?'Pedir para entrar':'Vincular'} disabled={busy||!name.trim()} onPress={join}/><Button title="Usar outro código" kind="secondary" disabled={busy} onPress={()=>{setGym(null);setError('');}}/></>}>
    {!!gym.city&&<Txt muted>{gym.city}</Txt>}
    <Field label="Seu nome, como a academia vai ver" value={name} maxLength={80} autoCapitalize="words" onChangeText={setName}/>
    {staff?<Txt muted>Depois da aprovação, você vê os alunos vinculados e o que cada um compartilha.</Txt>:<>
      <Txt v="strong">O que você quer compartilhar?</Txt>
      <SharingRow {...WORKOUTS} value={workouts} onChange={setWorkouts}/>
      <SharingRow {...MEASURES} value={measures} onChange={setMeasures}/>
      <Txt v="small" muted>Só o responsável e os professores aprovados por ele podem ver. Com tudo desligado, a academia vê apenas seu nome. Você pode mudar isso ou sair quando quiser.</Txt>
    </>}
    {!!error&&<Txt v="strong">{error}</Txt>}
  </Sheet>;
}

/** Cadastro novo, ou edição quando recebe a academia. */
export function GymForm({gym,onClose,onSaved}:{gym?:{id:string;name:string;city:string};onClose:()=>void;onSaved:(id:string)=>void}){
  const call=useGymCall();const {user}=useAccount();
  const [name,setName]=useState(gym?.name??'');const [city,setCity]=useState(gym?.city??'');const [person,setPerson]=useState(user?.name??'');
  const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  async function save(){
    if(busy)return;setBusy(true);setError('');
    try{
      if(gym){await call('gym_update',{gym:gym.id,name:name.trim(),city:city.trim()});onSaved(gym.id);}
      else onSaved(await call<string>('gym_create',{name:name.trim(),city:city.trim(),person:person.trim()}));
    }catch(e){setError(gymErrorText(e));setBusy(false);}
  }
  return <Sheet title={gym?'Editar academia':'Cadastrar academia'} onClose={onClose} footer={<Button title={busy?'Salvando...':gym?'Salvar':'Cadastrar'} disabled={busy||!name.trim()||(!gym&&!person.trim())} onPress={()=>void save()}/>}>
    <Field label="Nome da academia" value={name} maxLength={80} autoCapitalize="words" autoFocus={!gym} onChangeText={setName}/>
    <Field label="Cidade ou bairro (opcional)" value={city} maxLength={80} autoCapitalize="words" onChangeText={setCity}/>
    {!gym&&<Field label="Seu nome, como responsável" value={person} maxLength={80} autoCapitalize="words" onChangeText={setPerson}/>}
    {!gym&&<Txt v="small" muted>Você recebe um código para convidar alunos e professores.</Txt>}
    {!!error&&<Txt v="strong">{error}</Txt>}
  </Sheet>;
}
