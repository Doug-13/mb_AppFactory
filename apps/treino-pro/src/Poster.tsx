import React,{forwardRef} from 'react';
import {Image,PixelRatio,StyleSheet,Text,View} from 'react-native';
import type {TextStyle,ViewStyle} from 'react-native';
import Svg,{Circle,Defs,LinearGradient,Rect,Stop} from 'react-native-svg';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {clampPlace,cornerPlace,rectOf} from '@appfactory/post';
import type {Photo,Place,Size} from '@appfactory/post';
import {BRAND,display,plateOf} from './theme';
import {LogoMark} from './Logo';
import type {Post} from './post';

/** Tamanhos em pixels. safe: faixas que o Instagram cobre com os próprios botões, em cima e embaixo. */
export const FORMATS={story:{label:'Story',width:1080,height:1920,top:230,bottom:300,lines:6},feed:{label:'Feed',width:1080,height:1350,top:64,bottom:64,lines:4}};
export type Format=keyof typeof FORMATS;
/** Escurecido atrás dos textos, só quando há foto. */
export const SHADES={none:{label:'Sem fundo',top:0,bottom:0},soft:{label:'Suave',top:.45,bottom:.55},strong:{label:'Forte',top:.7,bottom:.85}};
export type Shade=keyof typeof SHADES;
/** Aparência de um texto colocado pela pessoa. */
export const TEXT_STYLES={brand:{label:'Verde',fill:BRAND.fill,ink:BRAND.ink},light:{label:'Branco',fill:'#FFFFFF',ink:BRAND.ink},dark:{label:'Preto',fill:BRAND.ink,ink:'#FFFFFF'},plain:{label:'Sem fundo',fill:'transparent',ink:'#FFFFFF'}};
export type TextLook=keyof typeof TEXT_STYLES;
export type PostText={id:string;text:string;look:TextLook;place:Place};
export const INFO='info';
const MARGIN=72,WIDE=1080-2*MARGIN;
const px=(n:number)=>n/PixelRatio.get();

/** Lugar do bloco de dados. Sem escolha da pessoa, fica embaixo e encolhe se não couber abaixo da marca. */
export function infoPlace(chosen:Place|null,box:Size,format:Format):Place{
  const f=FORMATS[format],room=f.height-f.top-f.bottom-120;
  return chosen?clampPlace(chosen,box,f):cornerPlace(box,f,{left:MARGIN,bottom:f.bottom},Math.min(1,room/Math.max(1,box.height)));
}

function T({children,size,bold,semi,color='#FFFFFF',style,rows,shadow}:{children:React.ReactNode;size:number;bold?:boolean;semi?:boolean;color?:string;style?:TextStyle;rows?:number;shadow?:boolean}){
  return <Text allowFontScaling={false} numberOfLines={rows} style={[{color,fontSize:px(size),lineHeight:px(size*(bold?1:1.3)),fontFamily:bold?display.bold:semi?display.semi:undefined},shadow&&{textShadowColor:'rgba(0,0,0,.6)',textShadowOffset:{width:0,height:px(3)},textShadowRadius:px(14)},style]}>{children}</Text>;
}
/** Um bloco no lugar escolhido. Só aparece depois de medido. */
function Placed({box,place,format,onBox,style,children}:{box:Size|undefined;place:Place|null;format:Format;onBox:(s:Size)=>void;style?:ViewStyle;children:React.ReactNode}){
  const r=box&&place?rectOf(place,box,FORMATS[format]):null;
  return <View onLayout={e=>{const {width,height}=e.nativeEvent.layout;onBox({width:width*PixelRatio.get(),height:height*PixelRatio.get()});}}
    style={[{position:'absolute',left:0,top:0,maxWidth:px(WIDE),opacity:r?1:0,transformOrigin:'top left',transform:[{translateX:px(r?.left??0)},{translateY:px(r?.top??0)},{scale:place?.scale??1}]},style]}>{children}</View>;
}

type Props={post:Post;/** Falso esconde todos os dados do treino. */info:boolean;title:boolean;shown:string[];lines:boolean;highlight:boolean;date:boolean;format:Format;photo:Photo|null;/** Parte visível da foto: 0 é o começo, 1 é o fim. */focus:number;shade:Shade;place:Place|null;texts:PostText[];/** Tamanho medido de cada bloco, em pixels da imagem. */boxes:Record<string,Size>;onBox:(id:string,s:Size)=>void;onPhotoError?:()=>void};

/** A imagem em tamanho real. As medidas são em pixels do arquivo final, convertidas para a densidade da tela. */
export const Poster=forwardRef<View,Props>(function Poster({post,info,title,shown,lines,highlight,date,format,photo,focus,shade,place,texts,boxes,onBox,onPhotoError},ref){
  const f=FORMATS[format],{theme}=post;
  const plate='letter' in theme?plateOf(theme.letter):null;
  const ground=photo||!plate?BRAND.ink:plate.fill,ink=photo||!plate?'#FFFFFF':plate.ink,accent=photo||!plate?BRAND.fill:plate.ink,lift=!!photo;
  const stats=post.stats.filter(s=>shown.includes(s.id)),list=lines?post.lines.slice(0,f.lines):[],more=lines?post.lines.length-list.length:0;
  const scale=photo?Math.max(f.width/photo.width,f.height/photo.height):1,pw=photo?photo.width*scale:0,ph=photo?photo.height*scale:0;
  const box=boxes[INFO],spot=info&&box?infoPlace(place,box,format):null,r=spot&&box?rectOf(spot,box,f):null;
  // O escurecido acompanha o bloco: começa do zero acima dele e, longe da base, volta a zero abaixo.
  const low=!!r&&r.top+r.height>f.height*.66,from=r?Math.max(0,r.top-260):0,to=r?low?f.height:Math.min(f.height,r.top+r.height+260):0,tall=Math.max(1,to-from);
  const dim=SHADES[shade],peak=r?Math.min(1,(r.top+Math.min(60,r.height*.3)-from)/tall):0,fall=r?Math.max(peak,(r.top+r.height-from)/tall):1;
  return <View ref={ref} collapsable={false} style={{width:px(f.width),height:px(f.height),backgroundColor:ground,overflow:'hidden'}}>
    {photo?<>
      <Image source={{uri:photo.uri}} resizeMode="cover" resizeMethod="resize" fadeDuration={0} onError={onPhotoError} style={{position:'absolute',width:px(pw),height:px(ph),left:px((f.width-pw)*focus),top:px((f.height-ph)*focus)}}/>
      {shade!=='none'&&<Svg width={px(f.width)} height={px(f.height)} viewBox={`0 0 ${f.width} ${f.height}`} style={StyleSheet.absoluteFill}>
        {/* offset precisa ser número: no Android, um texto como ".55" vale 0 e o escurecido começa com um corte. */}
        <Defs><LinearGradient id="cima" x1="0" y1="0" x2="0" y2="1"><Stop offset={0} stopColor="#0A0C0F" stopOpacity={dim.top}/><Stop offset={1} stopColor="#0A0C0F" stopOpacity={0}/></LinearGradient>
          <LinearGradient id="dados" x1="0" y1="0" x2="0" y2="1"><Stop offset={0} stopColor="#0A0C0F" stopOpacity={0}/><Stop offset={peak} stopColor="#0A0C0F" stopOpacity={dim.bottom}/><Stop offset={low?1:fall} stopColor="#0A0C0F" stopOpacity={dim.bottom}/><Stop offset={1} stopColor="#0A0C0F" stopOpacity={low?dim.bottom:0}/></LinearGradient></Defs>
        <Rect width={f.width} height={f.top+220} fill="url(#cima)"/>
        {r&&<Rect y={from} width={f.width} height={tall} fill="url(#dados)"/>}
      </Svg>}
    </>:<Svg width={px(f.width)} height={px(f.height)} viewBox={`0 0 ${f.width} ${f.height}`} style={StyleSheet.absoluteFill}>
      {[330,450,570].map(c=><Circle key={c} cx={f.width-190} cy={f.top+430} r={c} fill="none" stroke={accent} strokeWidth={8} opacity={plate?.2:.16}/>)}
    </Svg>}
    {!photo&&!(info&&list.length&&format==='feed')&&<View style={{position:'absolute',right:0,width:px(620),top:px(f.top+110),height:px(640),alignItems:'center',justifyContent:'center'}}>
      {'letter' in theme?<T size={640} bold color={ink}>{theme.letter}</T>:'icon' in theme?<MaterialCommunityIcons allowFontScaling={false} name={theme.icon as React.ComponentProps<typeof MaterialCommunityIcons>['name']} size={px(440)} color={accent}/>:<LogoMark size={px(380)} color={accent}/>}
    </View>}
    <View style={{position:'absolute',left:px(MARGIN),right:px(MARGIN),top:px(f.top),flexDirection:'row',alignItems:'center',gap:px(20)}}>
      <LogoMark size={px(76)} color={accent}/><T size={54} bold color={ink} shadow={lift} style={{flex:1}}>TrainingUp</T>{date&&post.date!==''&&<T size={36} semi color={ink} shadow={lift}>{post.date}</T>}
    </View>
    {info&&<Placed box={box} place={spot} format={format} onBox={s=>onBox(INFO,s)} style={{gap:px(28),...(list.length?{width:px(WIDE)}:null)}}>
      {title&&<View>
        {'big' in theme?<><T size={60} semi color={accent} shadow={lift}>{post.eyebrow}</T><T size={300} bold color={ink} shadow={lift} style={{marginBottom:px(-20)}}>{theme.big}</T><T size={88} bold color={ink} shadow={lift}>{post.title}</T></>
          :<><T size={48} semi color={accent} shadow={lift}>{plate?`${post.eyebrow} · ${'letter' in theme?theme.letter:''}`:post.eyebrow}</T><T size={post.title.length>24?100:124} bold color={ink} shadow={lift} rows={3}>{post.title}</T></>}
      </View>}
      {highlight&&post.highlight!==''&&<View style={{alignSelf:'flex-start',maxWidth:'100%',backgroundColor:accent,borderRadius:px(20),paddingHorizontal:px(28),paddingVertical:px(14)}}><T size={42} semi color={photo||!plate?BRAND.ink:plate.fill} rows={2}>{post.highlight}</T></View>}
      {stats.length>0&&<View style={{flexDirection:'row',flexWrap:'wrap',columnGap:px(56),rowGap:px(20)}}>{stats.map(s=><View key={s.id}><T size={82} bold color={ink} shadow={lift} style={{lineHeight:px(96)}}>{s.value}</T><T size={34} color={ink} shadow={lift}>{s.label}</T></View>)}</View>}
      {list.length>0&&<View style={{borderTopWidth:px(4),borderColor:ink,paddingTop:px(20),gap:px(8)}}>
        {list.map((l,i)=><View key={i} style={{flexDirection:'row',gap:px(24),alignItems:'baseline'}}><T size={38} color={ink} shadow={lift} style={{fontWeight:'600',flexShrink:0,maxWidth:px(560)}} rows={1}>{l.name}</T><T size={34} color={ink} shadow={lift} style={{flex:1,textAlign:'right'}} rows={1}>{l.detail}</T></View>)}
        {more>0&&<T size={34} color={ink} shadow={lift}>e mais {more}</T>}
      </View>}
    </Placed>}
    {texts.filter(x=>x.text.trim()).map(x=>{const look=TEXT_STYLES[x.look],b=boxes[x.id],plain=x.look==='plain';return <Placed key={x.id} box={b} place={b?clampPlace(x.place,b,f):null} format={format} onBox={s=>onBox(x.id,s)} style={{backgroundColor:look.fill,borderRadius:px(24),paddingHorizontal:px(plain?8:36),paddingTop:px(plain?4:16),paddingBottom:px(plain?8:22)}}>
      <T size={116} bold color={look.ink} shadow={plain} style={{textAlign:'center'}}>{x.text.trim()}</T>
    </Placed>;})}
  </View>;
});
