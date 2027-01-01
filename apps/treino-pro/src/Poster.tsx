import React,{forwardRef,useState} from 'react';
import {Image,PixelRatio,StyleSheet,Text,View} from 'react-native';
import type {TextStyle} from 'react-native';
import Svg,{Circle,Defs,LinearGradient,Rect,Stop} from 'react-native-svg';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type {Photo} from '@appfactory/post';
import {BRAND,display,plateOf} from './theme';
import {LogoMark} from './Logo';
import type {Post} from './post';

/** Tamanhos em pixels. safe: faixas que o Instagram cobre com os próprios botões, em cima e embaixo. */
export const FORMATS={story:{label:'Story',width:1080,height:1920,top:230,bottom:300,lines:6},feed:{label:'Feed',width:1080,height:1350,top:64,bottom:64,lines:4}};
export type Format=keyof typeof FORMATS;
type Props={post:Post;shown:string[];lines:boolean;highlight:boolean;date:boolean;format:Format;photo:Photo|null;/** Parte visível da foto: 0 é o começo, 1 é o fim. */focus:number;onPhotoError?:()=>void};

/** A imagem em tamanho real. As medidas são em pixels do arquivo final, convertidas para a densidade da tela. */
export const Poster=forwardRef<View,Props>(function Poster({post,shown,lines,highlight,date,format,photo,focus,onPhotoError},ref){
  const f=FORMATS[format],px=(n:number)=>n/PixelRatio.get(),{theme}=post;
  const plate='letter' in theme?plateOf(theme.letter):null;
  const ground=photo||!plate?BRAND.ink:plate.fill,ink=photo||!plate?'#FFFFFF':plate.ink,accent=photo||!plate?BRAND.fill:plate.ink;
  const T=({children,size,bold,semi,color=ink,style,rows}:{children:React.ReactNode;size:number;bold?:boolean;semi?:boolean;color?:string;style?:TextStyle;rows?:number})=><Text allowFontScaling={false} numberOfLines={rows} style={[{color,fontSize:px(size),lineHeight:px(size*(bold?1:1.3)),fontFamily:bold?display.bold:semi?display.semi:undefined},style]}>{children}</Text>;
  // Se o texto não couber abaixo da marca, o bloco inteiro encolhe.
  const [tall,setTall]=useState(0);const room=px(f.height-f.top-f.bottom-120),fit=tall>room?room/tall:1;
  const stats=post.stats.filter(s=>shown.includes(s.id)),list=lines?post.lines.slice(0,f.lines):[],more=lines?post.lines.length-list.length:0;
  const scale=photo?Math.max(f.width/photo.width,f.height/photo.height):1,pw=photo?photo.width*scale:0,ph=photo?photo.height*scale:0;
  return <View ref={ref} collapsable={false} style={{width:px(f.width),height:px(f.height),backgroundColor:ground,overflow:'hidden'}}>
    {photo?<>
      <Image source={{uri:photo.uri}} resizeMode="cover" resizeMethod="resize" fadeDuration={0} onError={onPhotoError} style={{position:'absolute',width:px(pw),height:px(ph),left:px((f.width-pw)*focus),top:px((f.height-ph)*focus)}}/>
      <Svg width={px(f.width)} height={px(f.height)} viewBox={`0 0 ${f.width} ${f.height}`} style={StyleSheet.absoluteFill}>
        <Defs><LinearGradient id="cima" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#0A0C0F" stopOpacity={.72}/><Stop offset="1" stopColor="#0A0C0F" stopOpacity={0}/></LinearGradient>
          <LinearGradient id="baixo" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#0A0C0F" stopOpacity={0}/><Stop offset=".55" stopColor="#0A0C0F" stopOpacity={.78}/><Stop offset="1" stopColor="#0A0C0F" stopOpacity={.94}/></LinearGradient></Defs>
        <Rect width={f.width} height={f.top+260} fill="url(#cima)"/><Rect y={f.height*(list.length?.28:.42)} width={f.width} height={f.height*(list.length?.72:.58)} fill="url(#baixo)"/>
      </Svg>
    </>:<Svg width={px(f.width)} height={px(f.height)} viewBox={`0 0 ${f.width} ${f.height}`} style={StyleSheet.absoluteFill}>
      {[330,450,570].map(r=><Circle key={r} cx={f.width-190} cy={f.top+430} r={r} fill="none" stroke={accent} strokeWidth={8} opacity={plate?.2:.16}/>)}
    </Svg>}
    {!photo&&!(list.length&&format==='feed')&&<View style={{position:'absolute',right:0,width:px(620),top:px(f.top+110),height:px(640),alignItems:'center',justifyContent:'center'}}>
      {'letter' in theme?<T size={640} bold>{theme.letter}</T>:'icon' in theme?<MaterialCommunityIcons allowFontScaling={false} name={theme.icon as React.ComponentProps<typeof MaterialCommunityIcons>['name']} size={px(440)} color={accent}/>:<LogoMark size={px(380)} color={accent}/>}
    </View>}
    <View style={{position:'absolute',left:px(72),right:px(72),top:px(f.top),flexDirection:'row',alignItems:'center',gap:px(20)}}>
      <LogoMark size={px(76)} color={accent}/><T size={54} bold style={{flex:1}}>TrainingUp</T>{date&&post.date!==''&&<T size={36} semi>{post.date}</T>}
    </View>
    <View onLayout={x=>setTall(x.nativeEvent.layout.height)} style={{position:'absolute',left:px(72),right:px(72),bottom:px(f.bottom),gap:px(28),transformOrigin:'bottom left',transform:[{scale:fit}]}}>
      <View>
        {'big' in theme?<><T size={60} semi color={accent}>{post.eyebrow}</T><T size={300} bold style={{marginBottom:px(-20)}}>{theme.big}</T><T size={88} bold>{post.title}</T></>
          :<><T size={48} semi color={accent}>{plate?`${post.eyebrow} · ${'letter' in theme?theme.letter:''}`:post.eyebrow}</T><T size={post.title.length>24?100:124} bold rows={3}>{post.title}</T></>}
      </View>
      {highlight&&post.highlight!==''&&<View style={{alignSelf:'flex-start',maxWidth:'100%',backgroundColor:accent,borderRadius:px(20),paddingHorizontal:px(28),paddingVertical:px(14)}}><T size={42} semi color={photo||!plate?BRAND.ink:plate.fill} rows={2}>{post.highlight}</T></View>}
      {stats.length>0&&<View style={{flexDirection:'row',flexWrap:'wrap',columnGap:px(56),rowGap:px(20)}}>{stats.map(s=><View key={s.id}><T size={82} bold style={{lineHeight:px(96)}}>{s.value}</T><T size={34}>{s.label}</T></View>)}</View>}
      {list.length>0&&<View style={{borderTopWidth:px(4),borderColor:ink,paddingTop:px(20),gap:px(8)}}>
        {list.map((l,i)=><View key={i} style={{flexDirection:'row',gap:px(24),alignItems:'baseline'}}><T size={38} style={{fontWeight:'600',flexShrink:0,maxWidth:px(560)}} rows={1}>{l.name}</T><T size={34} style={{flex:1,textAlign:'right'}} rows={1}>{l.detail}</T></View>)}
        {more>0&&<T size={34}>e mais {more}</T>}
      </View>}
    </View>
  </View>;
});
