import React,{useRef} from 'react';
import {PanResponder,Platform,View} from 'react-native';
import type {AccessibilityActionEvent,GestureResponderEvent,ViewStyle} from 'react-native';

type Props={label:string;style:ViewStyle;children?:React.ReactNode;/** Chamado no primeiro toque. */onStart:()=>void;/** Deslocamento em dp e ampliação desde o início do gesto. */onMove:(dx:number,dy:number,zoom:number)=>void;
  /** Para leitores de tela: um passo em cada direção. */onStep:(dx:number,dy:number)=>void};
const ACTIONS=[{name:'up',label:'Mover para cima'},{name:'down',label:'Mover para baixo'},{name:'left',label:'Mover para a esquerda'},{name:'right',label:'Mover para a direita'}];

/** No navegador, impede que a página role junto com o dedo. No celular, quem faz isso é o onShouldBlockNativeResponder. */
const STILL=Platform.OS==='web'?{touchAction:'none'} as unknown as ViewStyle:null;

/** Área que se arrasta com um dedo e muda de tamanho com dois. Fica por cima da imagem e não aparece no arquivo. */
export function Mover(props:Props){
  const live=useRef(props);live.current=props;
  // A cada dedo que entra ou sai, o gesto recomeça do ponto em que está, para o bloco não pular.
  const g=useRef({fingers:0,x:0,y:0,gap:1,dx:0,dy:0,zoom:1,lastDx:0,lastDy:0,lastZoom:1}).current;
  const read=(e:GestureResponderEvent)=>{
    const t=e.nativeEvent.touches,a=t[0]??e.nativeEvent,b=t[1];
    return {fingers:b?2:1,x:b?(a.pageX+b.pageX)/2:a.pageX,y:b?(a.pageY+b.pageY)/2:a.pageY,gap:b?Math.max(20,Math.hypot(a.pageX-b.pageX,a.pageY-b.pageY)):1};
  };
  const pan=useRef(PanResponder.create({
    onStartShouldSetPanResponder:()=>true,onMoveShouldSetPanResponder:()=>true,
    // A página não rola enquanto o bloco é arrastado.
    onPanResponderTerminationRequest:()=>false,onShouldBlockNativeResponder:()=>true,
    onPanResponderGrant:e=>{Object.assign(g,read(e),{dx:0,dy:0,zoom:1,lastDx:0,lastDy:0,lastZoom:1});live.current.onStart();},
    onPanResponderMove:e=>{
      const n=read(e);
      if(n.fingers!==g.fingers){Object.assign(g,n,{dx:g.lastDx,dy:g.lastDy,zoom:g.lastZoom});return;}
      g.lastDx=g.dx+n.x-g.x;g.lastDy=g.dy+n.y-g.y;g.lastZoom=g.zoom*n.gap/g.gap;
      live.current.onMove(g.lastDx,g.lastDy,g.lastZoom);
    },
  })).current;
  const act=(e:AccessibilityActionEvent)=>{const n=e.nativeEvent.actionName;props.onStart();if(n!=='activate')props.onStep(n==='left'?-1:n==='right'?1:0,n==='up'?-1:n==='down'?1:0);};
  return <View {...pan.panHandlers} accessible accessibilityRole="button" accessibilityLabel={props.label} accessibilityHint="Arraste para mudar de lugar" accessibilityActions={[{name:'activate'},...ACTIONS]} onAccessibilityAction={act} style={[props.style,STILL]}>{props.children}</View>;
}
