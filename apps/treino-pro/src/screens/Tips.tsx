import React,{useState} from 'react';
import {Linking,Pressable,View} from 'react-native';
import {SOURCES,STATS,TIPS,TOPICS,tipOfDay} from '@appfactory/training/tips';
import type {TipTopic} from '@appfactory/training/tips';
import {Card,Chips,Icon,Page,Txt,useDialog} from '../ui';
import {AdCard} from '../Ads';
import {useNav} from '../nav';
import {display,useTheme} from '../theme';

function Source({id}:{id:string}){
  const t=useTheme();const show=useDialog();const s=SOURCES[id]!;
  return <Pressable accessibilityRole="link" accessibilityLabel={'Abrir fonte: '+s.name} onPress={()=>void Linking.openURL(s.url).catch(()=>show({title:'Não foi possível abrir a fonte',text:s.url}))} style={({pressed})=>({flexDirection:'row',alignItems:'center',gap:6,minHeight:44,marginBottom:-10,opacity:pressed?.5:1})}>
    <Txt v="small" muted style={{flexShrink:1}}>Fonte: {s.name}</Txt><Icon name="open-outline" size={15} color={t.muted}/>
  </Pressable>;
}
function Bars({items}:{items:{label:string;value:number}[]}){
  const t=useTheme();
  return <View style={{gap:8}} importantForAccessibility="no-hide-descendants" aria-hidden>
    {items.map((b,i)=><View key={b.label} style={{flexDirection:'row',alignItems:'center',gap:10}}>
      <Txt v="small" muted style={{width:60}}>{b.label}</Txt>
      <View style={{flex:1,height:12,borderRadius:4,backgroundColor:t.sunken}}><View style={{width:`${b.value}%`,height:12,borderRadius:4,backgroundColor:i===items.length-1?t.line:t.muted}}/></View>
      <Txt v="small" style={{width:52,textAlign:'right',fontWeight:'600'}}>{String(b.value).replace('.',',')}%</Txt>
    </View>)}
  </View>;
}
export function Tips(){
  const [topic,setTopic]=useState<TipTopic>('treino');
  return <>
    <Chips items={TOPICS} value={topic} onChange={setTopic}/>
    {topic==='numeros'
      ?STATS.map(s=><Card key={s.id}><Txt style={{fontFamily:display.bold,fontSize:52,lineHeight:54}}>{s.value}</Txt><Txt>{s.text}</Txt>{s.bars&&<Bars items={s.bars}/>}<Source id={s.source}/></Card>)
      :TIPS.filter(x=>x.topic===topic).map((x,i)=><React.Fragment key={x.id}>{i===2&&<AdCard place="dicas"/>}<Card style={{gap:8}}><Txt v="heading">{x.title}</Txt><Txt>{x.text}</Txt><Source id={x.source}/></Card></React.Fragment>)}
    <Txt v="small" muted>Conteúdo informativo para adultos saudáveis. Não substitui a orientação de médico, nutricionista ou profissional de educação física.</Txt>
  </>;
}
/** Mesma área, aberta pela lista de alunos no modo professor. */
export function TipsPage(){const {back}=useNav();return <Page title="Dicas" onBack={back}><Tips/></Page>;}
export function TipOfDay({onMore}:{onMore:()=>void}){
  const tip=tipOfDay();const t=useTheme();
  return <Card label={'Dica do dia: '+tip.title+'. Ver todas as dicas'} onPress={onMore} style={{gap:6}}>
    <View style={{flexDirection:'row',alignItems:'center',gap:8}}><Icon name="bulb-outline" size={18} color={t.muted}/><Txt v="small" muted style={{flex:1}}>Dica do dia</Txt><Icon name="chevron-forward" size={18} color={t.muted}/></View>
    <Txt v="heading">{tip.title}</Txt><Txt muted>{tip.text}</Txt>
  </Card>;
}
