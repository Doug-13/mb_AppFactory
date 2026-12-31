import React,{useEffect,useState} from 'react';
import {AccessibilityInfo,View} from 'react-native';
import Svg,{Circle,Path,Rect} from 'react-native-svg';
import {bodyMap,figure} from '@appfactory/training';
import type {Shape} from '@appfactory/training';
import {useTheme} from './theme';

const path=(pts:[number,number][])=>pts.map(([x,y],i)=>`${i?'L':'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
function Drawing({shapes,size}:{shapes:Shape[];size:number}){
  const t=useTheme();
  const colors:Record<Shape['c'],string>=t.dark?{body:'#D5DAE1',far:'#7E8793',gear:'#59626E',metal:'#FFFFFF',muscle:'#F0523F',gap:t.sunken}:{body:'#3C4450',far:'#98A1AD',gear:'#BCC3CC',metal:'#15181D',muscle:'#E5402F',gap:t.sunken};
  return <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden pointerEvents="none" style={{width:size,height:size,borderRadius:size*.18,backgroundColor:t.sunken,overflow:'hidden'}}>
    <Svg width={size} height={size} viewBox="0 0 100 100">{shapes.map((s,i)=>{const c=colors[s.c];
      if(s.kind==='line')return <Path key={i} d={path(s.pts)} stroke={c} strokeWidth={s.w} fill="none" strokeLinecap="round" strokeLinejoin="round"/>;
      if(s.kind==='shape')return <Path key={i} d={path(s.pts)+'Z'} stroke={c} strokeWidth={s.w} fill={c} strokeLinejoin="round"/>;
      if(s.kind==='arc')return <Path key={i} d={`M${s.from.join(' ')}Q${s.via.join(' ')} ${s.to.join(' ')}`} stroke={c} strokeWidth={s.w} fill="none"/>;
      if(s.kind==='box')return <Rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} rx={4} fill={c}/>;
      if(s.kind==='ring')return <Circle key={i} cx={s.x} cy={s.y} r={s.r} fill="none" stroke={c} strokeWidth={3.5}/>;
      return <React.Fragment key={i}><Circle cx={s.x} cy={s.y} r={s.r} fill={c}/>{s.kind==='plate'&&<Circle cx={s.x} cy={s.y} r={2} fill={colors.gap}/>}</React.Fragment>;
    })}</Svg>
  </View>;
}
/** Desenho do exercício. Exercícios criados pela pessoa mostram o corpo com o grupo muscular. */
export const ExerciseFigure=React.memo(function ExerciseFigure({name,group,size=52}:{name:string;group:string;size?:number}){return <Drawing size={size} shapes={figure(name)??bodyMap([group])}/>;});
export const BodyFigure=React.memo(function BodyFigure({groups,size=56}:{groups:string;size?:number}){return <Drawing size={size} shapes={bodyMap(groups.split('|'))}/>;});

const CYCLE=2800;
/** O mesmo desenho em movimento. Fica parado quando o aparelho pede menos animações. */
export function MovingFigure({name,group,size=116}:{name:string;group:string;size?:number}){
  const [time,setTime]=useState<number|undefined>(undefined);const [still,setStill]=useState(true);
  useEffect(()=>{let alive=true;AccessibilityInfo.isReduceMotionEnabled().then(v=>{if(alive)setStill(v);}).catch(()=>{});const sub=AccessibilityInfo.addEventListener('reduceMotionChanged',setStill);return()=>{alive=false;sub.remove();};},[]);
  useEffect(()=>{if(still){setTime(undefined);return;}const start=Date.now();const id=setInterval(()=>setTime((1-Math.cos((Date.now()-start)/CYCLE*2*Math.PI))/2),50);return()=>clearInterval(id);},[still]);
  return <Drawing size={size} shapes={figure(name,time)??bodyMap([group])}/>;
}
