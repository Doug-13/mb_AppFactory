import React,{useState} from 'react';
import {View} from 'react-native';
import {formatNumber} from '@appfactory/training';
import {reportYears,yearReport} from '@appfactory/training/activities';
import type {YearReport as Report} from '@appfactory/training/activities';
import {Button,Card,Chips,Empty,Page,Txt} from '../ui';
import {AdBanner} from '../Ads';
import {useNav} from '../nav';
import {useStore} from '../store';
import {BRAND,display,useTheme} from '../theme';
import {duration,kcalText,kmText,plural} from '../format';
import {LogoMark} from '../Logo';
import {SendSheet} from './Exchange';
import {SportIcon} from './Activities';

const MONTH=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const rowLine=(r:Report['rows'][number])=>[plural(r.days,'dia','dias'),r.km?kmText(r.km):'',r.seconds>=60?duration(r.seconds):''].filter(Boolean).join(' · ');
const message=(r:Report)=>[`Meu ${r.year} no Treino Pro`,'',`${plural(r.days,'dia ativo','dias ativos')}, ${duration(r.seconds)} em movimento.`,...(r.km?[`Distância total: ${kmText(r.km)}.`]:[]),...(r.steps?[`${formatNumber(r.steps.total)} passos, média de ${formatNumber(r.steps.average)} por dia.`]:[]),...(r.kcal?[`Cerca de ${kcalText(r.kcal)}, em estimativa.`]:[]),'',...r.rows.map(x=>`${x.name}: ${rowLine(x)}`)].join('\n');

export function YearReport(){
  const {index,student}=useStore();const {back,push}=useNav();const t=useTheme();const [send,setSend]=useState(false);
  const years=student?reportYears(student):[];const [picked,setPicked]=useState<number|null>(null);
  if(!student)return null;
  const r=yearReport(student,picked??years[0]!);
  const most=Math.max(...r.months),best=r.months.indexOf(most);
  const facts=[{label:'Em movimento',value:duration(r.seconds)},...(r.km?[{label:'Distância total',value:kmText(r.km)}]:[]),...(r.longestRun?[{label:'Maior corrida',value:kmText(r.longestRun)}]:[]),...(r.kcal?[{label:'Calorias (estimativa)',value:kcalText(r.kcal)}]:[]),...(r.steps?[{label:'Passos',value:formatNumber(r.steps.total)},{label:'Média de passos por dia',value:formatNumber(r.steps.average)}]:[]),...(r.lifted?[{label:'Peso levantado',value:r.lifted>=10000?formatNumber(Math.round(r.lifted/100)/10)+' t':formatNumber(Math.round(r.lifted))+' kg'}]:[])];
  return <Page title="Relatório do ano" onBack={back} footer={r.days||r.steps?index.mode==='solo'?<View style={{flexDirection:'row',gap:10}}><View style={{flex:1}}><Button title="Só texto" kind="secondary" icon="share-social-outline" onPress={()=>setSend(true)}/></View><View style={{flex:1}}><Button title="Imagem" icon="camera-outline" onPress={()=>push({name:'post',source:{year:r.year}})}/></View></View>:<Button title="Compartilhar" icon="share-social-outline" onPress={()=>setSend(true)}/>:undefined}>
    {years.length>1&&<Chips items={years.map(y=>({id:String(y),label:String(y)}))} value={String(r.year)} onChange={y=>setPicked(Number(y))}/>}
    {!r.days&&!r.steps?<Empty icon="calendar-outline" title={`Nada registrado em ${r.year}`} text="Os treinos concluídos e as atividades lançadas aparecem aqui."/>:<>
      <View accessible accessibilityLabel={`${plural(r.days,'dia ativo','dias ativos')} em ${r.year}`} style={{backgroundColor:BRAND.ink,borderRadius:24,padding:22,gap:2,overflow:'hidden'}}>
        <View style={{position:'absolute',right:18,top:18}}><LogoMark size={44}/></View>
        <Txt color={BRAND.fill} style={{fontWeight:'700'}}>{r.year}</Txt>
        <Txt color="#FFFFFF" style={{fontFamily:display.bold,fontSize:104,lineHeight:106}}>{r.days}</Txt>
        <Txt v="heading" color="#FFFFFF">{r.days===1?'dia ativo':'dias ativos'}</Txt>
        <Txt color="#C9D0DA">{[r.sessions?plural(r.sessions,'treino','treinos'):'',r.activities?plural(r.activities,'atividade','atividades'):''].filter(Boolean).join(' e ')}</Txt>
      </View>
      <Card style={{flexDirection:'row',flexWrap:'wrap',columnGap:0,rowGap:18}}>{facts.map(f=><View key={f.label} style={{width:'50%',paddingRight:8}}><Txt v="small" muted>{f.label}</Txt><Txt v="heading">{f.value}</Txt></View>)}</Card>
      {r.days>0&&r.kcal===null&&<Txt v="small" muted>Registre o peso em Medidas para ver as calorias estimadas.</Txt>}
      {r.days>0&&<><Card><Txt v="heading">Dias ativos por mês</Txt>
        <View accessible accessibilityLabel={r.months.map((n,i)=>`${MONTH[i]}: ${n}`).join('; ')} style={{flexDirection:'row',alignItems:'flex-end',height:150,gap:4}}>
          {r.months.map((n,i)=><View key={i} style={{flex:1,alignItems:'center',justifyContent:'flex-end',height:150}}>
            {n>0&&<Txt v="small" style={{fontFamily:display.semi,fontSize:16}}>{n}</Txt>}
            <View style={{width:'72%',maxWidth:24,height:n?Math.max(4,n/most*98):2,borderTopLeftRadius:4,borderTopRightRadius:4,backgroundColor:n?t.line:t.border}}/>
            <Txt v="small" muted style={{marginTop:4}}>{MONTH[i]![0]}</Txt>
          </View>)}
        </View>
        <Txt v="small" muted>Mês mais ativo: {MONTH[best]!.toLowerCase()}, com {plural(most,'dia','dias')}.</Txt>
      </Card>
      <Card style={{gap:0,paddingVertical:6}}>{r.rows.map((x,i)=><View key={x.id} style={{flexDirection:'row',alignItems:'center',gap:14,paddingVertical:12,borderTopWidth:i?1:0,borderColor:t.border}}><SportIcon icon={x.icon}/><View style={{flex:1}}><Txt v="strong">{x.name}</Txt><Txt v="small" muted>{rowLine(x)}</Txt></View></View>)}</Card></>}
      <Txt v="small" muted>As calorias são uma estimativa pelo peso e pela intensidade média de cada atividade. O gasto real varia de pessoa para pessoa.</Txt>
      {index.mode==='solo'&&<AdBanner/>}
    </>}
    {send&&<SendSheet title="Compartilhar relatório" intro="Este é o texto que será enviado." message={message(r)} onClose={()=>setSend(false)}/>}
  </Page>;
}
