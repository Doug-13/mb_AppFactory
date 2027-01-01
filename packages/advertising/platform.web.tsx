import React from 'react';
import {Text,View} from 'react-native';
import type {StyleProp,ViewStyle} from 'react-native';

// O AdMob não existe no navegador. Com EXPO_PUBLIC_ADS=exemplo, a prévia mostra um anúncio fictício para conferir o desenho.
export type AdUnits={native:string;banner:string};
export type AdContent={headline:string;body:string;action:string;advertiser:string;icon:string|null};
export type LoadedAd={content:AdContent};
export const REAL_ADS=false;
const SAMPLE=process.env.EXPO_PUBLIC_ADS==='exemplo';
const ad:LoadedAd={content:{headline:'Exemplo de título de um anúncio nativo',body:'Aqui entra o texto do anunciante, em até duas linhas no cartão.',action:'Saiba mais',advertiser:'Anunciante',icon:null}};
export function AdsProvider({children}:{units:AdUnits;children:React.ReactNode}){return <>{children}</>;}
export function useNativeAd(_place:string):{ad:LoadedAd|null;waiting:boolean}{return {ad:SAMPLE?ad:null,waiting:false};}
export function AdFrame({style,children}:{ad:LoadedAd;style?:StyleProp<ViewStyle>;children:React.ReactNode}){return <View style={style}>{children}</View>;}
export function AdText({children}:{asset:'headline'|'body'|'action'|'advertiser';ad:LoadedAd;children:React.ReactElement}){return children;}
export function AdIcon(_:{ad:LoadedAd;size:number}){return null;}
export function AdMedia({style}:{ad:LoadedAd;style:StyleProp<ViewStyle>}){return <View style={[{alignItems:'center',justifyContent:'center'},style]}><Text style={{color:'#808890'}}>Imagem</Text></View>;}
export function Banner({width,maxHeight=100}:{width:number;maxHeight?:number}){return SAMPLE&&width>=300?<View style={{width,height:Math.min(60,maxHeight),backgroundColor:'#808890',alignItems:'center',justifyContent:'center'}}><Text style={{color:'#FFFFFF'}}>Banner de exemplo</Text></View>:null;}
export function useAdPrivacy():{required:boolean;open:()=>Promise<void>}{return {required:false,open:async()=>{}};}
