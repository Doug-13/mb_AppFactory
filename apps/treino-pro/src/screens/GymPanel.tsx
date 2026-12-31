import React,{useState} from 'react';
import {View} from 'react-native';
import {gymErrorText,inviteText,showGymCode} from '@appfactory/training/gym';
import {Button,Card,Empty,Field,Icon,IconButton,Page,Txt,useDialog} from '../ui';
import {useAccount} from '@appfactory/account';
import {useGymCall,useGymData} from '../gyms';
import type {GymPanelData,GymStudentRow} from '../gyms';
import {useNav} from '../nav';
import {display,useTheme} from '../theme';
import {plural,relativeDay} from '../format';
import {SendSheet} from './Exchange';
import {GymForm,Loading} from './Gyms';

const plain=(s:string)=>s.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function studentLine(s:GymStudentRow){
  if(!s.workouts)return s.measures?'Compartilha só as medidas':'Não compartilha treinos nem medidas';
  return s.last&&s.last<=Date.now()+86400000?`Último treino ${relativeDay(s.last)} · ${plural(s.month,'treino','treinos')} em 30 dias`:'Ainda sem treinos';
}
/** Tela da equipe: código de convite, alunos vinculados e professores. */
export function GymPanel({id}:{id:string}){
  const {back,push}=useNav();const call=useGymCall();const {user}=useAccount();const show=useDialog();const t=useTheme();
  const {data:g,error,reload}=useGymData<GymPanelData>('gym_panel',{gym:id});
  const [query,setQuery]=useState('');const [invite,setInvite]=useState(false);const [edit,setEdit]=useState(false);const [busy,setBusy]=useState(false);
  if(!g)return <Page title="Academia" onBack={back}><Loading error={error} onRetry={()=>void reload()}/></Page>;
  const owner=g.role==='owner';
  async function run(fn:string,args:Record<string,unknown>={},after:()=>unknown=reload){
    if(busy)return;setBusy(true);
    try{await call(fn,{gym:id,...args});await after();}catch(e){show({title:'Não foi possível concluir',text:gymErrorText(e)});}
    setBusy(false);
  }
  const asking=g.staff.filter(s=>!s.approved),team=g.staff.filter(s=>s.approved);
  const list=g.students.filter(s=>plain(s.name).includes(plain(query.trim())));
  const drop=(s:{user:string;name:string})=>show({title:`Tirar ${s.name} da equipe?`,text:'A pessoa deixa de ver os alunos na hora.',confirm:'Tirar da equipe',danger:true,onConfirm:()=>void run('gym_remove_staff',{user:s.user})});
  return <Page title={g.name} subtitle={g.city||undefined} onBack={back} right={owner?<IconButton name="create-outline" label="Editar academia" onPress={()=>setEdit(true)}/>:undefined}>
    <Card><Txt v="small" muted>Código para alunos e professores</Txt>
      <Txt style={{fontFamily:display.bold,fontSize:44,lineHeight:50,letterSpacing:2}}>{showGymCode(g.code)}</Txt>
      <Button title="Convidar alunos" icon="share-social-outline" onPress={()=>setInvite(true)}/>
      {owner&&<Button title="Gerar outro código" kind="secondary" disabled={busy} onPress={()=>show({title:'Gerar outro código?',text:'O código atual para de funcionar. Quem já está vinculado continua.',confirm:'Gerar outro',onConfirm:()=>void run('gym_new_code')})}/>}
    </Card>
    {asking.length>0&&<Txt v="heading">Pedidos para entrar na equipe</Txt>}
    {asking.map(s=><Card key={s.user}><Txt v="strong">{s.name}</Txt><Txt v="small" muted>Aprove só quem trabalha com você. Essa pessoa verá os treinos e medidas que os alunos compartilham.</Txt>
      <Button title="Aprovar como professor" disabled={busy} onPress={()=>void run('gym_approve_staff',{user:s.user})}/><Button title="Recusar" kind="secondary" disabled={busy} onPress={()=>void run('gym_remove_staff',{user:s.user})}/></Card>)}
    <Txt v="heading">{g.students.length?plural(g.students.length,'aluno vinculado','alunos vinculados'):'Alunos vinculados'}</Txt>
    {g.students.length>5&&<Field label="Buscar aluno" value={query} onChangeText={setQuery} placeholder="Nome" autoCorrect={false}/>}
    {!g.students.length?<Empty icon="people-outline" title="Nenhum aluno vinculado ainda" text="Envie o convite. Cada aluno escolhe o que compartilhar com a academia."/>:
      list.map(s=><Card key={s.user} label={'Abrir '+s.name} onPress={()=>push({name:'gymStudent',gym:id,user:s.user})} style={{flexDirection:'row',alignItems:'center',padding:14}}><View style={{flex:1,gap:2}}><Txt v="strong" lines={1}>{s.name}</Txt><Txt v="small" muted>{studentLine(s)}</Txt></View><Icon name="chevron-forward" color={t.muted}/></Card>)}
    {g.students.length>0&&!list.length&&<Txt muted>Nenhum aluno com esse nome.</Txt>}
    <Txt v="heading">Equipe</Txt>
    <Card style={{gap:0,paddingVertical:4}}>
      <View style={{minHeight:52,justifyContent:'center'}}><Txt v="strong">{g.owner}</Txt><Txt v="small" muted>Responsável</Txt></View>
      {team.map(s=><View key={s.user} style={{minHeight:56,flexDirection:'row',alignItems:'center',borderTopWidth:1,borderColor:t.border}}><View style={{flex:1}}><Txt v="strong">{s.name}</Txt><Txt v="small" muted>Professor</Txt></View>{owner&&<IconButton name="close" label={`Tirar ${s.name} da equipe`} color={t.muted} onPress={()=>drop(s)}/>}</View>)}
    </Card>
    {owner?<Button title="Excluir academia" kind="secondary" disabled={busy} onPress={()=>show({title:`Excluir ${g.name}?`,text:'Todos os alunos e professores são desvinculados. Os treinos e medidas continuam com cada aluno. Não dá para desfazer.',confirm:'Excluir academia',danger:true,onConfirm:()=>void run('gym_delete',{},back)})}/>
      :<Button title="Sair da equipe" kind="secondary" disabled={busy} onPress={()=>show({title:`Sair da equipe de ${g.name}?`,text:'Você deixa de ver os alunos dela.',confirm:'Sair da equipe',danger:true,onConfirm:()=>void run('gym_remove_staff',{user:user?.id},back)})}/>}
    {invite&&<SendSheet title="Convidar alunos" intro="O aluno usa este código no app e escolhe o que compartilhar. O mesmo código serve para um professor pedir entrada na equipe." message={inviteText(g.name,g.code)} onClose={()=>setInvite(false)}/>}
    {edit&&<GymForm gym={g} onClose={()=>setEdit(false)} onSaved={()=>{setEdit(false);void reload();}}/>}
  </Page>;
}
