import React from 'react';
import {View} from 'react-native';
import Svg,{G,Path,Rect} from 'react-native-svg';
import {BRAND,display} from './theme';
import {Txt} from './ui';

/** Um T formado por uma barra com anilhas. O desenho é o mesmo de assets/logo.svg. */
export function LogoMark({size,color=BRAND.fill}:{size:number;color?:string}){
  return <Svg width={size} height={size} viewBox="112 126 800 800"><G fill={color}>
    <Rect x={128} y={318} width={768} height={84} rx={20}/>
    <Rect x={270} y={190} width={92} height={340} rx={30}/><Rect x={662} y={190} width={92} height={340} rx={30}/>
    <Rect x={178} y={240} width={66} height={240} rx={26}/><Rect x={780} y={240} width={66} height={240} rx={26}/>
    <Path d="M448 318H576V772L448 862Z"/>
  </G></Svg>;
}
export function Wordmark(){return <View accessible accessibilityLabel="Treino Pro" style={{flexDirection:'row',alignItems:'center',gap:10}}><LogoMark size={36}/><Txt style={{fontFamily:display.bold,fontSize:28,lineHeight:32}} color="#FFFFFF">Treino <Txt style={{fontFamily:display.bold,fontSize:28,lineHeight:32}} color={BRAND.fill}>Pro</Txt></Txt></View>;}
