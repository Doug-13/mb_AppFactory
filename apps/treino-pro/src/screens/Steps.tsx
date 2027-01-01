import React,{useState} from 'react';
import {View} from 'react-native';
import {formatNumber} from '@appfactory/training';
import {dayTime,recentSteps,stepsSummary} from '@appfactory/training/steps';
import {openSettings,openStore} from '@appfactory/steps';
import {Button,Card,Icon,Page,Txt,errorText,useDialog} from '../ui';
import {useNav} from '../nav';
import {useStore} from '../store';
import {useSteps} from '../steps';
import {display,useTheme} from '../theme';
import {WEEKDAYS,fullDate,plural} from '../format';
import {PolicyLink} from '../Privacy';
import {SportIcon} from './Activities';

/** Sete dias, com hoje em destaque. */
function WeekSteps({days}:{days:{at:number;count:number}[]}){
  const t=useTheme();const most=Math.max(1,...days.map(d=>d.count));
  return <View accessible accessibilityLabel={'Passos nos últimos 7 dias: '+days.map(d=>formatNumber(d.count)).join(', ')} style={{flexDirection:'row',alignItems:'flex-end',gap:6}}>
    {days.map((d,i)=><View key={d.at} style={{flex:1,alignItems:'center',gap:4}}>
      <Text7 n={d.count}/>
      <View style={{width:'70%',maxWidth:24,height:d.count?Math.max(4,d.count/most*72):2,borderTopLeftRadius:4,borderTopRightRadius:4,backgroundColor:d.count?t.line:t.border,opacity:i===6?1:.55}}/>
      <Txt v="small" muted style={i===6&&{fontWeight:'700',color:t.text}}>{WEEKDAYS[(new Date(d.at).getDay()+6)%7]}</Txt>
    </View>)}
  </View>;
}
const Text7=({n}:{n:number})=><Txt v="small" style={{fontFamily:display.semi,fontSize:15}}>{n>=1000?formatNumber(Math.round(n/100)/10)+' mil':n||''}</Txt>;

/** Cartão de Hoje. Some quando o aparelho não tem suporte e não há passos guardados. */
export function StepsToday(){
  const {student}=useStore();const {status,on}=useSteps();const {push}=useNav();const t=useTheme();
  const days=recentSteps(student?.steps),any=days.some(d=>d.count);
  if(!on&&!any){
    if(!status||status==='none')return null;
    return <Card label="Contar meus passos" onPress={()=>push({name:'steps'})} style={{flexDirection:'row',alignItems:'center',gap:14,padding:14}}><SportIcon icon="shoe-print"/><View style={{flex:1}}><Txt v="strong">Contar meus passos</Txt><Txt v="small" muted>O próprio celular conta, pelo Health Connect</Txt></View><Icon name="chevron-forward" color={t.muted}/></Card>;
  }
  return <Card label={`Passos hoje: ${formatNumber(days[6]!.count)}`} onPress={()=>push({name:'steps'})}>
    <View style={{flexDirection:'row',alignItems:'center'}}><View style={{flex:1}}><Txt v="small" muted>Passos hoje</Txt><Txt v="title">{formatNumber(days[6]!.count)}</Txt></View><Icon name="chevron-forward" color={t.muted}/></View>
    <WeekSteps days={days}/>
  </Card>;
}
export function StepsPage(){
  const {student,updateStudent}=useStore();const {status,on,blocked,failed,connect,disconnect,refresh}=useSteps();const {back}=useNav();const show=useDialog();const [busy,setBusy]=useState(false);
  if(!student)return null;
  const days=recentSteps(student.steps,30).filter(d=>d.count),all=stepsSummary(student.steps);
  const average=days.length?Math.round(days.reduce((n,d)=>n+d.count,0)/days.length):0;
  const allow=async()=>{if(busy)return;setBusy(true);
    try{if(!await connect())show({title:'Permissão não concedida',text:'Para contar seus passos, abra o Health Connect e permita que o Treino Pro leia Passos.',confirm:'Abrir Health Connect',cancel:'Agora não',onConfirm:()=>void openSettings().catch(()=>{})});}
    catch(e){show({title:'Não foi possível ligar',text:errorText(e)});}
    setBusy(false);};
  const erase=()=>show({title:'Apagar os passos guardados?',text:'Eles saem deste app e do relatório do ano, e a contagem é desligada. O que está no Health Connect não muda.',confirm:'Apagar passos',danger:true,onConfirm:()=>{disconnect().then(()=>updateStudent(s=>({...s,steps:{}}))).catch(e=>show({title:'Não foi possível apagar',text:errorText(e)}));}});
  return <Page title="Passos" onBack={back}>
    {all&&<Card><Txt v="heading">Últimos 7 dias</Txt><WeekSteps days={recentSteps(student.steps)}/></Card>}
    {all&&<Card style={{flexDirection:'row',flexWrap:'wrap',columnGap:0,rowGap:18}}>{[{label:'Média em 30 dias',value:formatNumber(average)},{label:'Melhor dia',value:formatNumber(all.best.count),more:fullDate(dayTime(all.best.day))}].map(f=><View key={f.label} style={{width:'50%',paddingRight:8}}><Txt v="small" muted>{f.label}</Txt><Txt v="heading">{f.value}</Txt>{f.more&&<Txt v="small" muted>{f.more}</Txt>}</View>)}</Card>}
    {status==='none'&&<Txt muted>{all?'Os passos chegam pelo aplicativo instalado no celular.':'Este aparelho não tem suporte ao Health Connect, de onde vêm os passos.'}</Txt>}
    {status==='install'&&<Card><Txt v="heading">Instale o Health Connect</Txt><Txt muted>É o app do Google que guarda os passos no celular. Neste aparelho, ele precisa ser instalado ou atualizado.</Txt><Button title="Abrir na Play Store" onPress={()=>void openStore().catch(()=>show({title:'Não foi possível abrir a Play Store',text:'Procure por Health Connect na loja.'}))}/></Card>}
    {status==='ready'&&!on&&<Card><Txt v="heading">Contar meus passos</Txt><Txt>O Treino Pro lê só o total de passos de cada dia, pelo Health Connect do Android. Os 30 dias anteriores entram também, se houver registro.</Txt><Txt muted>Os totais ficam no seu histórico e, se você entrou com uma conta, na cópia dela. Não vão para o professor nem são usados em anúncios.</Txt><Button title="Permitir" icon="footsteps-outline" disabled={busy} onPress={()=>void allow()}/></Card>}
    {status==='ready'&&on&&<>
      {blocked&&<Card><Txt v="heading">Sem permissão para ler os passos</Txt><Txt muted>A permissão foi retirada no Health Connect. Os dias já guardados continuam aqui.</Txt><Button title="Permitir de novo" disabled={busy} onPress={()=>void allow()}/></Card>}
      {failed&&!blocked&&<Card><Txt v="heading">Não foi possível ler os passos</Txt><Button title="Tentar de novo" kind="secondary" onPress={refresh}/></Card>}
      {!all&&!blocked&&!failed&&<Card><Txt v="heading">Ainda sem passos</Txt><Txt muted>Ande um pouco e volte daqui a alguns minutos. Se continuar vazio, seu Android pode não contar sozinho: instale o Google Fit ou o app de saúde do aparelho e ligue o envio para o Health Connect.</Txt></Card>}
      <Button title="Abrir Health Connect" kind="secondary" onPress={()=>void openSettings().catch(()=>{})}/>
      <Button title="Desligar contagem" kind="secondary" onPress={()=>void disconnect().catch(e=>show({title:'Não foi possível desligar',text:errorText(e)}))}/>
    </>}
    {all&&<Button title="Apagar passos guardados" kind="secondary" icon="trash-outline" onPress={erase}/>}
    <Txt v="small" muted>Os passos não entram nas calorias, para não contar duas vezes uma corrida ou a esteira.{all?` ${plural(all.days,'dia guardado','dias guardados')}.`:''}</Txt>
    <PolicyLink/>
  </Page>;
}
