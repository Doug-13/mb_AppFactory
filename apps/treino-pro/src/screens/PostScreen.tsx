import React,{useMemo,useRef,useState} from 'react';
import {Linking,PixelRatio,Switch,View,useWindowDimensions} from 'react-native';
import {canShare,pickPhoto,shareView,takePhoto} from '@appfactory/post';
import type {Photo} from '@appfactory/post';
import {activitiesOf} from '@appfactory/training/activities';
import {Button,Card,Chips,Page,Txt,errorText,useDialog} from '../ui';
import {useNav} from '../nav';
import {useStore} from '../store';
import {useTheme} from '../theme';
import {FORMATS,Poster} from '../Poster';
import type {Format} from '../Poster';
import {activityPost,sessionPost,yearPost} from '../post';

export type PostSource={session:string}|{activity:string}|{year:number};
function Toggle({label,detail,value,onChange,first}:{label:string;detail?:string;value:boolean;onChange:(v:boolean)=>void;first?:boolean}){
  const t=useTheme();
  return <View style={{flexDirection:'row',alignItems:'center',gap:12,minHeight:56,borderTopWidth:first?0:1,borderColor:t.border}}><View style={{flex:1}}><Txt>{label}</Txt>{detail&&<Txt v="small" muted lines={1}>{detail}</Txt>}</View><Switch accessibilityLabel={'Mostrar '+label} value={value} onValueChange={onChange}/></View>;
}
export function PostScreen({source}:{source:PostSource}){
  const {student}=useStore();const {back}=useNav();const show=useDialog();const t=useTheme();const window=useWindowDimensions();
  const post=useMemo(()=>{
    if(!student)return null;
    if('year' in source)return yearPost(source.year,student);
    if('activity' in source){const a=activitiesOf(student).find(x=>x.id===source.activity);return a?activityPost(a,student):null;}
    const s=student.sessions.find(x=>x.id===source.session);return s?sessionPost(s,student):null;
  },[student,source]);
  const [photo,setPhoto]=useState<Photo|null>(null);const [format,setFormat]=useState<Format>('story');const [focus,setFocus]=useState('0.5');
  const [shown,setShown]=useState<string[]>(()=>post?post.stats.filter(s=>s.on).map(s=>s.id):[]);
  const [lines,setLines]=useState(false);const [highlight,setHighlight]=useState(true);const [date,setDate]=useState(true);const [busy,setBusy]=useState(false);
  const canvas=useRef<View>(null);
  if(!post)return null;
  const f=FORMATS[format],real={width:f.width/PixelRatio.get(),height:f.height/PixelRatio.get()};
  const zoom=Math.min((Math.min(window.width,560)-40)/real.width,Math.max(320,window.height*.56)/real.height);
  const ratio=photo?photo.width/photo.height-f.width/f.height:0;
  async function choose(from:'camera'|'gallery'){
    if(busy)return;setBusy(true);
    try{
      const p=await(from==='camera'?takePhoto():pickPhoto());
      if(p==='denied')show({title:'A câmera não foi liberada',text:'Libere a câmera para o Treino Pro nos ajustes do aparelho ou escolha uma foto da galeria.',confirm:'Abrir ajustes',cancel:'Agora não',onConfirm:()=>void Linking.openSettings().catch(()=>{})});
      else if(p){setPhoto(p);setFocus('0.5');}
    }catch(e){show({title:from==='camera'?'Não foi possível abrir a câmera':'Não foi possível abrir a foto',text:from==='camera'?'Tire a foto com a câmera do aparelho e escolha em Galeria.':errorText(e)});}
    setBusy(false);
  }
  async function send(){
    if(!canShare){show({title:'Disponível no celular',text:'No aplicativo instalado, este botão abre o envio para Instagram, WhatsApp e outros.'});return;}
    if(busy)return;setBusy(true);
    try{await shareView(canvas,{width:f.width,height:f.height},'Postar treino');}catch(e){show({title:'Não foi possível criar a imagem',text:errorText(e)});}
    setBusy(false);
  }
  return <Page title={'year' in source?'Postar meu ano':'Postar treino'} onBack={back} footer={<Button title="Postar ou enviar" icon="share-social-outline" disabled={busy} onPress={()=>void send()}/>}>
    <View accessible accessibilityRole="image" accessibilityLabel={`Imagem para postar: ${post.eyebrow}, ${post.title}. ${post.stats.filter(s=>shown.includes(s.id)).map(s=>s.label+' '+s.value).join(', ')}`} style={{alignSelf:'center',width:real.width*zoom,height:real.height*zoom,borderRadius:16,overflow:'hidden',backgroundColor:t.sunken}}>
      <View style={{width:real.width,height:real.height,transformOrigin:'top left',transform:[{scale:zoom}]}}>
        <Poster ref={canvas} post={post} shown={shown} lines={lines} highlight={highlight} date={date} format={format} photo={photo} focus={Number(focus)} onPhotoError={()=>{setPhoto(null);show({title:'Não foi possível abrir a foto',text:'Escolha outra imagem.'});}}/>
      </View>
    </View>
    <View style={{flexDirection:'row',gap:10}}><View style={{flex:1}}><Button title="Câmera" kind="secondary" icon="camera-outline" disabled={busy} onPress={()=>void choose('camera')}/></View><View style={{flex:1}}><Button title="Galeria" kind="secondary" icon="image-outline" disabled={busy} onPress={()=>void choose('gallery')}/></View></View>
    {photo&&<Button title="Usar sem foto" kind="secondary" icon="close" onPress={()=>setPhoto(null)}/>}
    <View style={{gap:8}}><Txt v="small" style={{fontWeight:'600'}}>Formato</Txt><Chips items={(Object.keys(FORMATS) as Format[]).map(id=>({id,label:FORMATS[id].label}))} value={format} onChange={setFormat}/></View>
    {Math.abs(ratio)>.02&&<View style={{gap:8}}><Txt v="small" style={{fontWeight:'600'}}>Parte da foto que aparece</Txt><Chips items={ratio>0?[{id:'0',label:'Esquerda'},{id:'0.5',label:'Centro'},{id:'1',label:'Direita'}]:[{id:'0',label:'Topo'},{id:'0.5',label:'Centro'},{id:'1',label:'Base'}]} value={focus} onChange={setFocus}/></View>}
    <Card style={{gap:0,paddingVertical:10}}><Txt v="heading" style={{paddingVertical:6}}>O que aparece</Txt>
      {post.stats.map((s,i)=><Toggle key={s.id} first={!i} label={s.label} detail={s.value} value={shown.includes(s.id)} onChange={v=>setShown(x=>v?[...x,s.id]:x.filter(id=>id!==s.id))}/>)}
      {post.highlight!==''&&<Toggle label="Nova maior carga" detail={post.highlight.replace('Nova maior carga: ','')} value={highlight} onChange={setHighlight}/>}
      {post.lines.length>0&&<Toggle label={post.linesLabel} detail={post.lines.map(l=>l.name).join(', ')} value={lines} onChange={setLines}/>}
      {post.date!==''&&<Toggle label="Data" detail={post.date} value={date} onChange={setDate}/>}
    </Card>
    <Txt v="small" muted>Seu peso e suas medidas nunca aparecem. A foto é usada só para montar esta imagem e não vai para a sua conta.</Txt>
  </Page>;
}
