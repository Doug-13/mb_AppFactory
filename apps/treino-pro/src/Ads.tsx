import React,{useState} from 'react';
import {StyleSheet,Text,View} from 'react-native';
import {AdFrame,AdIcon,AdMedia,AdText,Banner,useAdPrivacy,useNativeAd} from '@appfactory/advertising';
import type {LoadedAd} from '@appfactory/advertising';
import {Button,Card,Txt,errorText,useDialog} from './ui';
import {useTheme} from './theme';

/** Lugares com anúncio. Ficam fora do treino em andamento, dos formulários, das medidas, dos passos e das telas do professor. */
type Place='hoje'|'dicas'|'historico'|'concluido';

function Label({ad}:{ad:LoadedAd}){
  const t=useTheme();
  // O espaço à direita é do ícone AdChoices, que o Google desenha por cima.
  return <View style={{flexDirection:'row',alignItems:'center',gap:8,paddingRight:28,minHeight:20}}>
    <View style={{borderWidth:1,borderColor:t.muted,borderRadius:4,paddingHorizontal:5,minHeight:18,justifyContent:'center'}}><Text style={{fontSize:12,fontWeight:'600',color:t.muted}}>Anúncio</Text></View>
    {ad.content.advertiser!==''&&<AdText asset="advertiser" ad={ad}><Text numberOfLines={1} style={{flexShrink:1,fontSize:13,color:t.muted}}>{ad.content.advertiser}</Text></AdText>}
  </View>;
}
function Headline({ad,lines}:{ad:LoadedAd;lines:number}){const t=useTheme();return <AdText asset="headline" ad={ad}><Text numberOfLines={lines} style={{fontSize:16,lineHeight:21,fontWeight:'700',color:t.text}}>{ad.content.headline}</Text></AdText>;}
function Action({ad}:{ad:LoadedAd}){
  const t=useTheme();
  return ad.content.action?<AdText asset="action" ad={ad}><Text numberOfLines={1} style={{alignSelf:'flex-start',overflow:'hidden',borderWidth:1,borderColor:t.border,borderRadius:10,paddingHorizontal:14,paddingVertical:9,fontSize:14,fontWeight:'700',color:t.text}}>{ad.content.action}</Text></AdText>:null;
}
/** Anúncio nativo com a cara dos cartões do app. compact: imagem à esquerda, em uma faixa baixa. */
export function AdCard({place,compact}:{place:Place;compact?:boolean}){
  const t=useTheme();const {ad,waiting}=useNativeAd(place);
  const box=[styles.box,{backgroundColor:t.surface}];
  if(!ad)return waiting?<View style={[box,{height:compact?COMPACT:FULL,opacity:.5}]}/>:null;
  const media={backgroundColor:t.sunken,borderRadius:10,overflow:'hidden' as const};
  return compact
    ?<AdFrame ad={ad} style={[box,{minHeight:COMPACT}]}><View style={{gap:10}}><Label ad={ad}/>
      <View style={{flexDirection:'row',gap:14}}><AdMedia ad={ad} style={[media,{width:120,height:120,aspectRatio:undefined}]}/>
        <View style={{flex:1,justifyContent:'space-between',gap:8}}><Headline ad={ad} lines={3}/><Action ad={ad}/></View></View></View></AdFrame>
    :<AdFrame ad={ad} style={[box,{minHeight:FULL}]}><View style={{gap:12}}><Label ad={ad}/>
      <AdMedia ad={ad} style={[media,{width:'100%',height:170,aspectRatio:undefined}]}/>
      <View style={{flexDirection:'row',gap:12,alignItems:'center'}}><AdIcon ad={ad} size={44}/><View style={{flex:1,gap:2}}><Headline ad={ad} lines={2}/>{ad.content.body!==''&&<AdText asset="body" ad={ad}><Text numberOfLines={2} style={{fontSize:14,lineHeight:19,color:t.muted}}>{ad.content.body}</Text></AdText>}</View></View>
      <Action ad={ad}/></View></AdFrame>;
}
/** Fica no fim da rolagem, separado dos botões para evitar toque sem querer. */
export function AdBanner(){
  const [width,setWidth]=useState(0);
  return <View onLayout={e=>setWidth(e.nativeEvent.layout.width)} style={{alignItems:'center',marginTop:16}}><Banner width={width}/></View>;
}
export function AdsSettings(){
  const {required,open}=useAdPrivacy();const show=useDialog();
  return <Card><Txt v="heading">Anúncios</Txt><Txt muted>O app é gratuito e mostra anúncios do Google. Seus treinos, medidas e passos não são usados para escolher os anúncios.</Txt>
    {required&&<Button title="Privacidade dos anúncios" kind="secondary" onPress={()=>{open().catch(e=>show({title:'Não foi possível abrir',text:errorText(e)}));}}/>}</Card>;
}
const COMPACT=182,FULL=376;
const styles=StyleSheet.create({box:{borderRadius:18,padding:16}});
