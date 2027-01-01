import React,{useCallback,useMemo,useRef,useState} from 'react';
import {Linking,PixelRatio,Pressable,ScrollView,Switch,Text,View,useWindowDimensions} from 'react-native';
import {MAX_SCALE,MIN_SCALE,Mover,canShare,clampPlace,freeSpot,pickPhoto,rectOf,shareView,takePhoto} from '@appfactory/post';
import type {Photo,Place,Size} from '@appfactory/post';
import {newId} from '@appfactory/training';
import {activitiesOf} from '@appfactory/training/activities';
import {Button,Card,Chips,Field,Icon,Page,Stepper,Txt,errorText,useDialog} from '../ui';
import type {IconName} from '../ui';
import {useNav} from '../nav';
import {useStore} from '../store';
import {useTheme} from '../theme';
import {FORMATS,INFO,Poster,SHADES,TEXT_STYLES,infoPlace} from '../Poster';
import type {Format,PostText,Shade,TextLook} from '../Poster';
import {activityPost,sessionPost,yearPost} from '../post';

export type PostSource={session:string}|{activity:string}|{year:number};
function Toggle({label,detail,value,onChange,first}:{label:string;detail?:string;value:boolean;onChange:(v:boolean)=>void;first?:boolean}){
  const t=useTheme();
  return <View style={{flexDirection:'row',alignItems:'center',gap:12,minHeight:56,borderTopWidth:first?0:1,borderColor:t.border}}><View style={{flex:1}}><Txt>{label}</Txt>{detail&&<Txt v="small" muted lines={1}>{detail}</Txt>}</View><Switch accessibilityLabel={'Mostrar '+label} value={value} onValueChange={onChange}/></View>;
}
const MAX_TEXTS=5;
const PHRASES=['Tá pago','Bora!','Treino feito','Mais um pra conta','Foco total','Sem desculpas','Bora treinar?','Segue o plano'];
function Pill({label,icon,on,onPress}:{label:string;icon?:IconName;on?:boolean;onPress:()=>void}){
  const t=useTheme(),ink=on?t.onAction:t.text;
  return <Pressable accessibilityRole="button" accessibilityLabel={icon?'Escrever um texto':on?`Remover ${label}`:`Colocar ${label}`} accessibilityState={{selected:!!on}} onPress={onPress} style={{minHeight:44,flexDirection:'row',gap:8,alignItems:'center',paddingHorizontal:16,borderRadius:22,backgroundColor:on?t.action:t.sunken}}>{icon&&<Icon name={icon} size={18} color={ink}/>}<Text style={{fontSize:15,fontWeight:'600',color:ink}}>{label}</Text>{on&&<Icon name="close" size={16} color={ink}/>}</Pressable>;
}
function SizeStepper({place,onChange}:{place:Place|null;onChange:(p:Place)=>void}){
  return place&&<Stepper label="Tamanho" value={Math.round(place.scale*10)*10} min={MIN_SCALE*100} max={MAX_SCALE*100} step={10} format={n=>n+'%'} onChange={n=>onChange({...place,scale:n/100})}/>;
}
export function PostScreen({source}:{source:PostSource}){
  const {student}=useStore();const {back}=useNav();const show=useDialog();const t=useTheme();const window=useWindowDimensions();
  const post=useMemo(()=>{
    if(!student)return null;
    if('year' in source)return yearPost(source.year,student);
    if('activity' in source){const a=activitiesOf(student).find(x=>x.id===source.activity);return a?activityPost(a,student):null;}
    const s=student.sessions.find(x=>x.id===source.session);return s?sessionPost(s,student):null;
  },[student,source]);
  const [photo,setPhoto]=useState<Photo|null>(null);const [format,setFormat]=useState<Format>('story');const [focus,setFocus]=useState('0.5');const [shade,setShade]=useState<Shade>('soft');
  const [shown,setShown]=useState<string[]>(()=>post?post.stats.filter(s=>s.on).map(s=>s.id):[]);
  const [info,setInfo]=useState(true);const [title,setTitle]=useState(true);const [lines,setLines]=useState(false);const [highlight,setHighlight]=useState(true);const [date,setDate]=useState(true);const [busy,setBusy]=useState(false);
  const [place,setPlace]=useState<Place|null>(null);const [texts,setTexts]=useState<PostText[]>([]);const [selected,setSelected]=useState<string|null>(null);const [boxes,setBoxes]=useState<Record<string,Size>>({});
  const canvas=useRef<View>(null),start=useRef<Place|null>(null);
  const measure=useCallback((id:string,s:Size)=>setBoxes(b=>{const old=b[id];return old&&Math.abs(old.width-s.width)<1&&Math.abs(old.height-s.height)<1?b:{...b,[id]:s};}),[]);
  if(!post)return null;
  const noun='year' in source?'Dados do ano':'activity' in source?'Dados da atividade':'Dados do treino';
  const f=FORMATS[format],dp=PixelRatio.get(),real={width:f.width/dp,height:f.height/dp};
  const zoom=Math.min((Math.min(window.width,560)-40)/real.width,Math.max(320,window.height*.56)/real.height);
  const ratio=photo?photo.width/photo.height-f.width/f.height:0;
  const stats=post.stats.filter(s=>shown.includes(s.id));
  const hasInfo=info&&(title||stats.length>0||(highlight&&post.highlight!=='')||(lines&&post.lines.length>0));
  const current=texts.find(x=>x.id===selected)??null,onInfo=selected===INFO&&hasInfo;
  const placeOf=(id:string):Place|null=>{const box=boxes[id];if(!box)return null;if(id===INFO)return infoPlace(place,box,format);const x=texts.find(y=>y.id===id);return x?clampPlace(x.place,box,f):null;};
  function move(id:string,next:Place){
    const box=boxes[id];if(!box)return;const p=clampPlace(next,box,f);
    if(id===INFO)setPlace(p);else setTexts(all=>all.map(x=>x.id===id?{...x,place:p}:x));
  }
  /** Um texto deixado em branco some quando a pessoa passa para outra coisa. */
  function select(id:string|null){setSelected(id);setTexts(all=>all.some(x=>x.id!==id&&!x.text.trim())?all.filter(x=>x.id===id||x.text.trim()):all);}
  function add(text:string){
    if(texts.length>=MAX_TEXTS){show({title:`A imagem aceita até ${MAX_TEXTS} textos`,text:'Remova um deles para colocar outro.'});return;}
    const taken=[...texts.map(x=>x.place.y),...(hasInfo?[placeOf(INFO)?.y??.75]:[])],id=newId();
    setTexts(all=>[...all.filter(x=>x.text.trim()),{id,text,look:'brand',place:{x:.5,y:freeSpot(taken,[.4,.3,.5,.6,.25,.7]),scale:1}}]);setSelected(id);
  }
  const change=(id:string,patch:Partial<PostText>)=>setTexts(all=>all.map(x=>x.id===id?{...x,...patch}:x));
  const drop=(id:string)=>{setTexts(all=>all.filter(x=>x.id!==id));setSelected(null);};
  const handles=[...(hasInfo?[{id:INFO,label:noun}]:[]),...texts.filter(x=>x.text.trim()).map(x=>({id:x.id,label:'Texto '+x.text.trim()}))];
  async function choose(from:'camera'|'gallery'){
    if(busy)return;setBusy(true);
    try{
      const p=await(from==='camera'?takePhoto():pickPhoto());
      if(p==='denied')show({title:'A câmera não foi liberada',text:'Libere a câmera para o TrainingUp nos ajustes do aparelho ou escolha uma foto da galeria.',confirm:'Abrir ajustes',cancel:'Agora não',onConfirm:()=>void Linking.openSettings().catch(()=>{})});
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
    <View style={{alignSelf:'center',width:real.width*zoom,height:real.height*zoom}}>
      <Pressable accessibilityRole="image" accessibilityLabel={`Imagem para postar: ${[...(hasInfo&&title?[post.eyebrow+', '+post.title]:[]),...(hasInfo?stats.map(s=>s.label+' '+s.value):[]),...texts.map(x=>x.text)].join('. ')}`} onPress={()=>select(null)} style={{width:'100%',height:'100%',borderRadius:16,overflow:'hidden',backgroundColor:t.sunken}}>
        <View style={{width:real.width,height:real.height,transformOrigin:'top left',transform:[{scale:zoom}]}}>
          <Poster ref={canvas} post={post} info={hasInfo} title={title} shown={shown} lines={lines} highlight={highlight} date={date} format={format} photo={photo} focus={Number(focus)} shade={shade} place={place} texts={texts} boxes={boxes} onBox={measure} onPhotoError={()=>{setPhoto(null);show({title:'Não foi possível abrir a foto',text:'Escolha outra imagem.'});}}/>
        </View>
      </Pressable>
      {handles.map(h=>{
        const p=placeOf(h.id),box=boxes[h.id];if(!p||!box)return null;
        const r=rectOf(p,box,f),k=zoom/dp,on=h.id===selected,extraX=Math.max(6,(44-r.width*k)/2),extraY=Math.max(6,(44-r.height*k)/2);
        return <Mover key={h.id} label={h.label} onStart={()=>{start.current=p;if(!on)select(h.id);}} onMove={(dx,dy,grow)=>{const s=start.current;if(s)move(h.id,{x:s.x+dx/k/f.width,y:s.y+dy/k/f.height,scale:s.scale*grow});}} onStep={(dx,dy)=>move(h.id,{...p,x:p.x+dx*.05,y:p.y+dy*.05})}
          style={{position:'absolute',left:r.left*k-extraX,top:r.top*k-extraY,width:r.width*k+2*extraX,height:r.height*k+2*extraY,borderRadius:10,borderWidth:2,borderStyle:'dashed',borderColor:on?'#FFFFFF':'transparent'}}/>;
      })}
    </View>
    <Txt v="small" muted style={{textAlign:'center'}}>Arraste os textos para mudar de lugar. Use dois dedos para mudar o tamanho.</Txt>
    <View style={{gap:8}}><Txt v="small" style={{fontWeight:'600'}}>Textos para a imagem</Txt>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{flexGrow:0,marginHorizontal:-20}} contentContainerStyle={{gap:8,paddingHorizontal:20}}>
        <Pill label="Escrever" icon="create-outline" onPress={()=>add('')}/>
        {PHRASES.map(p=>{const used=texts.find(x=>x.text.trim()===p);return <Pill key={p} label={p} on={!!used} onPress={()=>used?drop(used.id):add(p)}/>;})}
      </ScrollView>
    </View>
    {current&&<Card style={{gap:14}}>
      <Field key={current.id} label="Seu texto" value={current.text} maxLength={60} autoFocus={!current.text} placeholder="Ex.: Mais um dia vencido" onChangeText={text=>change(current.id,{text})}/>
      <Chips items={(Object.keys(TEXT_STYLES) as TextLook[]).map(id=>({id,label:TEXT_STYLES[id].label}))} value={current.look} onChange={look=>change(current.id,{look})}/>
      <SizeStepper place={placeOf(current.id)} onChange={p=>move(current.id,p)}/>
      <Button title="Remover texto" kind="secondary" icon="trash-outline" onPress={()=>drop(current.id)}/>
    </Card>}
    {onInfo&&<Card style={{gap:14}}>
      <Txt v="heading">{noun}</Txt>
      <SizeStepper place={placeOf(INFO)} onChange={p=>move(INFO,p)}/>
      {place&&<Button title="Voltar ao lugar original" kind="secondary" icon="refresh-outline" onPress={()=>setPlace(null)}/>}
      <Button title="Remover da imagem" kind="secondary" icon="trash-outline" onPress={()=>{setInfo(false);setSelected(null);}}/>
    </Card>}
    <View style={{flexDirection:'row',gap:10}}><View style={{flex:1}}><Button title="Câmera" kind="secondary" icon="camera-outline" disabled={busy} onPress={()=>void choose('camera')}/></View><View style={{flex:1}}><Button title="Galeria" kind="secondary" icon="image-outline" disabled={busy} onPress={()=>void choose('gallery')}/></View></View>
    {photo&&<Button title="Usar sem foto" kind="secondary" icon="close" onPress={()=>setPhoto(null)}/>}
    {photo&&<View style={{gap:8}}><Txt v="small" style={{fontWeight:'600'}}>Escurecer a foto atrás dos dados</Txt><Chips items={(Object.keys(SHADES) as Shade[]).map(id=>({id,label:SHADES[id].label}))} value={shade} onChange={setShade}/></View>}
    <View style={{gap:8}}><Txt v="small" style={{fontWeight:'600'}}>Formato</Txt><Chips items={(Object.keys(FORMATS) as Format[]).map(id=>({id,label:FORMATS[id].label}))} value={format} onChange={setFormat}/></View>
    {Math.abs(ratio)>.02&&<View style={{gap:8}}><Txt v="small" style={{fontWeight:'600'}}>Parte da foto que aparece</Txt><Chips items={ratio>0?[{id:'0',label:'Esquerda'},{id:'0.5',label:'Centro'},{id:'1',label:'Direita'}]:[{id:'0',label:'Topo'},{id:'0.5',label:'Centro'},{id:'1',label:'Base'}]} value={focus} onChange={setFocus}/></View>}
    <Card style={{gap:0,paddingVertical:10}}><Txt v="heading" style={{paddingVertical:6}}>O que aparece</Txt>
      <Toggle first label={noun} detail={info?'Arraste na imagem para mudar de lugar':'Fora da imagem'} value={info} onChange={setInfo}/>
      {info&&<>
        <Toggle label="Título" detail={post.title} value={title} onChange={setTitle}/>
        {post.stats.map(s=><Toggle key={s.id} label={s.label} detail={s.value} value={shown.includes(s.id)} onChange={v=>setShown(x=>v?[...x,s.id]:x.filter(id=>id!==s.id))}/>)}
        {post.highlight!==''&&<Toggle label="Nova maior carga" detail={post.highlight.replace('Nova maior carga: ','')} value={highlight} onChange={setHighlight}/>}
        {post.lines.length>0&&<Toggle label={post.linesLabel} detail={post.lines.map(l=>l.name).join(', ')} value={lines} onChange={setLines}/>}
      </>}
      {post.date!==''&&<Toggle label="Data" detail={post.date} value={date} onChange={setDate}/>}
    </Card>
    <Txt v="small" muted>Seu peso e suas medidas nunca aparecem. A foto é usada só para montar esta imagem e não vai para a sua conta.</Txt>
  </Page>;
}
