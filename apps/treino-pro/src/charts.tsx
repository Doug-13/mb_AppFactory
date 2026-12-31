import React,{useState} from 'react';
import {Pressable,View} from 'react-native';
import Svg,{Circle,Line,Path,Rect,Text as SvgText} from 'react-native-svg';
import {formatNumber} from '@appfactory/training';
import type {LoadPoint} from '@appfactory/training';
import {display,useTheme} from './theme';
import {Txt} from './ui';
import {fullDate,shortDate} from './format';

function niceTicks(min:number,max:number){
  if(min===max){min=Math.max(0,min-1);max+=1;}
  const rough=(max-min)/3,power=10**Math.floor(Math.log10(rough));
  const step=[1,2,5,10].map(m=>m*power).find(s=>s>=rough)!;
  const ticks:number[]=[];
  for(let v=Math.floor(min/step)*step;ticks.length<8;v+=step){ticks.push(Math.round(v*100)/100);if(v>=max)break;}
  return ticks;
}
/** Uma série ao longo do tempo. Toque em um ponto para ver data e valor. */
export function LineChart({points,unit}:{points:LoadPoint[];unit:string}){
  const t=useTheme();const [width,setWidth]=useState(0);const [picked,setPicked]=useState<number|null>(null);
  const height=190,left=44,right=20,top=18,bottom=28;
  const last=points.length-1,shown=picked!==null&&picked<=last?picked:last;
  const ticks=niceTicks(Math.min(...points.map(p=>p.value)),Math.max(...points.map(p=>p.value)));
  const lo=ticks[0]!,hi=ticks[ticks.length-1]!,from=points[0]!.at,span=points[last]!.at-from;
  const x=(at:number)=>span?left+(at-from)/span*(width-left-right):(left+width-right)/2;
  const y=(v:number)=>top+(hi-v)/(hi-lo)*(height-top-bottom);
  const path=points.map((p,i)=>(i?'L':'M')+x(p.at)+' '+y(p.value)).join('');
  const point=points[shown]!;
  return <View style={{gap:4}}>
    <View style={{flexDirection:'row',alignItems:'baseline',gap:8}}><Txt v="number">{formatNumber(point.value)} {unit}</Txt><Txt v="small" muted>{fullDate(point.at)}</Txt></View>
    <Pressable accessibilityLabel={`Gráfico com ${points.length} registros, de ${formatNumber(points[0]!.value)} a ${formatNumber(points[last]!.value)} ${unit}`} onLayout={e=>setWidth(e.nativeEvent.layout.width)} onPress={e=>{const px=e.nativeEvent.locationX;let best=0;points.forEach((p,i)=>{if(Math.abs(x(p.at)-px)<Math.abs(x(points[best]!.at)-px))best=i;});setPicked(best);}} style={{height}}>
      {width>0&&<View pointerEvents="none"><Svg width={width} height={height}>
        {ticks.map(v=><React.Fragment key={v}><Line x1={left} x2={width-right} y1={y(v)} y2={y(v)} stroke={t.border} strokeWidth={1}/><SvgText fontFamily={display.semi} x={left-8} y={y(v)+4} fontSize={14} fill={t.muted} textAnchor="end">{formatNumber(v)}</SvgText></React.Fragment>)}
        {span>0&&<Path d={path+`L${x(points[last]!.at)} ${height-bottom}L${x(from)} ${height-bottom}Z`} fill={t.line} opacity={.1}/>}
        <Path d={path} stroke={t.line} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round"/>
        <Line x1={x(point.at)} x2={x(point.at)} y1={top} y2={height-bottom} stroke={t.muted} strokeWidth={1}/>
        {points.length<=20&&points.map((p,i)=><Circle key={i} cx={x(p.at)} cy={y(p.value)} r={4} fill={t.line} stroke={t.surface} strokeWidth={2}/>)}
        <Circle cx={x(point.at)} cy={y(point.value)} r={6} fill={t.line} stroke={t.surface} strokeWidth={2}/>
        <SvgText fontFamily={display.semi} x={span?left:x(from)} y={height-8} fontSize={14} fill={t.muted} textAnchor={span?'start':'middle'}>{shortDate(from)}</SvgText>
        {span>0&&<SvgText fontFamily={display.semi} x={width-right} y={height-8} fontSize={14} fill={t.muted} textAnchor="end">{shortDate(points[last]!.at)}</SvgText>}
      </Svg></View>}
    </Pressable>
  </View>;
}
/** Treinos por semana: a semana atual fica em destaque. */
export function WeekBars({weeks}:{weeks:{at:number;count:number}[]}){
  const t=useTheme();const [width,setWidth]=useState(0);
  const height=150,top=22,bottom=26,max=Math.max(3,...weeks.map(w=>w.count)),slot=width/weeks.length,bar=Math.min(24,slot-8);
  return <View accessible accessibilityLabel={'Treinos por semana: '+weeks.map(w=>`${shortDate(w.at)}, ${w.count}`).join('; ')} onLayout={e=>setWidth(e.nativeEvent.layout.width)} style={{height}}>
    {width>0&&<Svg width={width} height={height}>
      <Line x1={0} x2={width} y1={height-bottom} y2={height-bottom} stroke={t.border} strokeWidth={1}/>
      {weeks.map((w,i)=>{const h=w.count/max*(height-top-bottom),cx=slot*(i+.5),now=i===weeks.length-1,yy=height-bottom-h;return <React.Fragment key={w.at}>
        {h>0&&<><Rect x={cx-bar/2} y={yy} width={bar} height={h} rx={4} fill={t.line} opacity={now?1:.55}/><SvgText fontFamily={display.semi} x={cx} y={yy-6} fontSize={16} fill={t.text} textAnchor="middle">{w.count}</SvgText></>}
        {(i%2===1)&&<SvgText fontFamily={display.semi} x={i===weeks.length-1?width:cx} y={height-8} fontSize={14} fill={t.muted} textAnchor={i===weeks.length-1?'end':'middle'}>{now?'esta sem.':shortDate(w.at)}</SvgText>}
      </React.Fragment>;})}
    </Svg>}
  </View>;
}
