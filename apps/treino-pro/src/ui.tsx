import React,{createContext,useCallback,useContext,useMemo,useState} from 'react';
import {KeyboardAvoidingView,Modal,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import type {StyleProp,TextInputProps,TextStyle,ViewStyle} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import {display,plateOf,useTheme} from './theme';

export type IconName=React.ComponentProps<typeof Ionicons>['name'];
export const MAX_WIDTH=760;

type Variant='title'|'heading'|'number'|'body'|'strong'|'small';
export function Txt({children,v='body',muted,color,style,lines}:{children:React.ReactNode;v?:Variant;muted?:boolean;color?:string;style?:StyleProp<TextStyle>;lines?:number}){
  const t=useTheme();
  return <Text numberOfLines={lines} accessibilityRole={v==='title'||v==='heading'?'header':undefined} style={[styles[v],{color:color??(muted?t.muted:t.text)},style]}>{children}</Text>;
}

export function Icon({name,size=22,color}:{name:IconName;size?:number;color?:string}){const t=useTheme();return <Ionicons name={name} size={size} color={color??t.text}/>;}
export function IconButton({name,label,onPress,color,disabled}:{name:IconName;label:string;onPress:()=>void;color?:string;disabled?:boolean}){
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled}} disabled={disabled} onPress={onPress} hitSlop={4} style={({pressed})=>[styles.iconButton,{opacity:disabled?.3:pressed?.5:1}]}><Icon name={name} color={color}/></Pressable>;
}

/** Anilha com a letra do treino. É a identidade visual do app. */
export function Plate({letter,size=44,faded}:{letter:string;size?:number;faded?:boolean}){
  const p=plateOf(letter);
  return <View accessible accessibilityLabel={'Treino '+letter} style={{width:size,height:size,borderRadius:size/2,backgroundColor:p.fill,alignItems:'center',justifyContent:'center',opacity:faded?.35:1}}>
    <View style={{position:'absolute',top:size*.08,left:size*.08,right:size*.08,bottom:size*.08,borderRadius:size/2,borderWidth:Math.max(1,size*.025),borderColor:p.ink,opacity:.45}}/>
    <Text allowFontScaling={false} style={{fontFamily:display.bold,fontSize:size*.56,lineHeight:size*.68,color:p.ink}}>{letter}</Text>
  </View>;
}

export function Button({title,onPress,kind='primary',icon,disabled,fill,ink}:{title:string;onPress:()=>void;kind?:'primary'|'secondary'|'danger';icon?:IconName;disabled?:boolean;fill?:string;ink?:string}){
  const t=useTheme();
  const bg=kind==='secondary'?'transparent':kind==='danger'?t.danger:fill??t.action;
  const fg=kind==='secondary'?t.text:kind==='danger'?(t.dark?'#15181D':'#FFFFFF'):ink??t.onAction;
  return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={({pressed})=>[styles.button,{backgroundColor:bg,borderColor:kind==='secondary'?t.border:bg,opacity:disabled?.4:pressed?.75:1}]}>
    {icon&&<Icon name={icon} size={20} color={fg}/>}
    <Text style={{fontWeight:'700',fontSize:16,color:fg,textAlign:'center',flexShrink:1}}>{title}</Text>
  </Pressable>;
}
export function Card({children,style,onPress,label}:{children:React.ReactNode;style?:StyleProp<ViewStyle>;onPress?:()=>void;label?:string}){
  const t=useTheme();
  const base=[styles.card,{backgroundColor:t.surface},style];
  return onPress?<Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({pressed})=>[base,pressed&&{opacity:.7}]}>{children}</Pressable>:<View style={base}>{children}</View>;
}
export function Field({label,suffix,error,style,...props}:TextInputProps&{label:string;suffix?:string;error?:string}){
  const t=useTheme();
  return <View style={{gap:6}}>
    <Txt v="small" style={{fontWeight:'600'}}>{label}</Txt>
    <View style={[styles.field,{backgroundColor:t.surface,borderColor:error?t.danger:t.border}]}>
      <TextInput {...props} accessibilityLabel={label} placeholderTextColor={t.muted} style={[{flex:1,minWidth:0,color:t.text,fontSize:16,paddingHorizontal:14,paddingVertical:12},props.multiline&&{minHeight:92,textAlignVertical:'top'},style]}/>
      {suffix&&<Txt muted style={{paddingRight:14}}>{suffix}</Txt>}
    </View>
    {error&&<Txt v="small" color={t.danger}>{error}</Txt>}
  </View>;
}
export function Stepper({label,value,onChange,min,max,step=1,format}:{label:string;value:number;onChange:(n:number)=>void;min:number;max:number;step?:number;format?:(n:number)=>string}){
  const t=useTheme();
  return <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12}}>
    <Txt v="strong" style={{flex:1}}>{label}</Txt>
    <View style={{flexDirection:'row',alignItems:'center',backgroundColor:t.sunken,borderRadius:12}}>
      <IconButton name="remove" label={'Diminuir '+label} disabled={value<=min} onPress={()=>onChange(Math.max(min,value-step))}/>
      <Txt v="number" style={{minWidth:64,textAlign:'center'}}>{format?format(value):value}</Txt>
      <IconButton name="add" label={'Aumentar '+label} disabled={value>=max} onPress={()=>onChange(Math.min(max,value+step))}/>
    </View>
  </View>;
}
export function Chips<K extends string>({items,value,onChange}:{items:{id:K;label:string}[];value:K;onChange:(id:K)=>void}){
  const t=useTheme();
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{flexGrow:0,marginHorizontal:-20}} contentContainerStyle={{gap:8,paddingHorizontal:20}}>
    {items.map(i=>{const on=i.id===value;return <Pressable key={i.id} accessibilityRole="button" accessibilityState={{selected:on}} onPress={()=>onChange(i.id)} style={{minHeight:44,justifyContent:'center',paddingHorizontal:16,borderRadius:22,backgroundColor:on?t.action:t.sunken}}><Text style={{fontSize:15,fontWeight:'600',color:on?t.onAction:t.text}}>{i.label}</Text></Pressable>;})}
  </ScrollView>;
}
export function Empty({icon,title,text}:{icon:IconName;title:string;text:string}){
  const t=useTheme();
  return <View style={{alignItems:'center',paddingVertical:28,gap:8}}><Icon name={icon} size={36} color={t.muted}/><Txt v="heading" style={{textAlign:'center'}}>{title}</Txt><Txt muted style={{textAlign:'center',maxWidth:340}}>{text}</Txt></View>;
}

export function Page({title,subtitle,onBack,backIcon='arrow-back',right,children,footer,tabs}:{title?:string;subtitle?:string;onBack?:()=>void;backIcon?:IconName;right?:React.ReactNode;children:React.ReactNode;footer?:React.ReactNode;tabs?:React.ReactNode}){
  const t=useTheme();const inset=useSafeAreaInsets();
  return <View style={{flex:1,backgroundColor:t.background,paddingLeft:inset.left,paddingRight:inset.right}}>
    <View style={{paddingTop:inset.top}}>
      <View style={[styles.column,{minHeight:60,paddingHorizontal:onBack?8:20,paddingRight:8,flexDirection:'row',alignItems:'center',gap:4}]}>
        {onBack&&<IconButton name={backIcon} label="Voltar" onPress={onBack}/>}
        <View style={{flex:1,paddingVertical:8}}>{title&&<Txt v="heading" lines={1}>{title}</Txt>}{subtitle&&<Txt v="small" muted lines={1}>{subtitle}</Txt>}</View>
        {right}
      </View>
    </View>
    <KeyboardAvoidingView style={{flex:1}} behavior="padding">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingBottom:footer||tabs?24:24+inset.bottom}}><View style={[styles.column,{padding:20,paddingTop:8,gap:16}]}>{children}</View></ScrollView>
      {footer&&<View style={{backgroundColor:t.surface,borderTopWidth:1,borderColor:t.border,paddingBottom:tabs?0:inset.bottom}}><View style={[styles.column,{paddingHorizontal:20,paddingVertical:12,gap:10}]}>{footer}</View></View>}
    </KeyboardAvoidingView>
    {tabs&&<View style={{backgroundColor:t.surface,borderTopWidth:1,borderColor:t.border,paddingBottom:inset.bottom}}><View style={[styles.column,{flexDirection:'row'}]}>{tabs}</View></View>}
  </View>;
}
export function TabItem({icon,label,active,onPress}:{icon:string;label:string;active:boolean;onPress:()=>void}){
  const t=useTheme();const color=active?t.text:t.muted;
  return <Pressable accessibilityRole="tab" accessibilityState={{selected:active}} onPress={onPress} style={{flex:1,minHeight:60,alignItems:'center',justifyContent:'center',gap:3}}>
    <View style={{paddingHorizontal:16,paddingVertical:3,borderRadius:14,backgroundColor:active?t.sunken:'transparent'}}><Icon name={(active?icon:icon+'-outline') as IconName} color={color}/></View>
    <Text maxFontSizeMultiplier={1.2} style={{fontSize:12,fontWeight:active?'700':'500',color}}>{label}</Text>
  </Pressable>;
}

export function Sheet({title,onClose,children,footer}:{title:string;onClose:()=>void;children:React.ReactNode;footer?:React.ReactNode}){
  const t=useTheme();const inset=useSafeAreaInsets();
  return <Modal transparent visible animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
    <KeyboardAvoidingView behavior="padding" style={{flex:1,justifyContent:'flex-end',backgroundColor:'rgba(0,0,0,.55)',paddingTop:inset.top+24}}>
      <Pressable accessibilityLabel="Fechar" onPress={onClose} style={StyleSheet.absoluteFill}/>
      <View style={[styles.column,{backgroundColor:t.background,borderTopLeftRadius:24,borderTopRightRadius:24,maxHeight:'100%',flexShrink:1}]}>
        <View style={{flexDirection:'row',alignItems:'center',paddingLeft:20,paddingRight:8,paddingTop:10}}><Txt v="heading" style={{flex:1}}>{title}</Txt><IconButton name="close" label="Fechar" onPress={onClose}/></View>
        <ScrollView keyboardShouldPersistTaps="handled" style={{flexShrink:1}} contentContainerStyle={{padding:20,paddingTop:8,gap:16,paddingBottom:footer?16:20+inset.bottom}}>{children}</ScrollView>
        {footer&&<View style={{padding:20,paddingTop:12,paddingBottom:12+inset.bottom,gap:10,borderTopWidth:1,borderColor:t.border}}>{footer}</View>}
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}

type Ask={title:string;text?:string;confirm?:string;cancel?:string;danger?:boolean;onConfirm?:()=>void};
const DialogContext=createContext<(a:Ask)=>void>(()=>{});
export const useDialog=()=>useContext(DialogContext);
export const errorText=(e:unknown)=>e instanceof Error?e.message:String(e);
export function DialogProvider({children}:{children:React.ReactNode}){
  const t=useTheme();const [ask,setAsk]=useState<Ask|null>(null);
  const show=useCallback((a:Ask)=>setAsk(a),[]);
  const close=()=>setAsk(null);
  return <DialogContext.Provider value={useMemo(()=>show,[show])}>{children}
    {ask&&<Modal transparent visible animationType="fade" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
      <View style={{flex:1,alignItems:'center',justifyContent:'center',padding:24,backgroundColor:'rgba(0,0,0,.55)'}}>
        <View accessibilityViewIsModal style={{backgroundColor:t.surface,borderRadius:20,padding:22,gap:12,width:'100%',maxWidth:420}}>
          <Txt v="heading">{ask.title}</Txt>{ask.text&&<Txt muted>{ask.text}</Txt>}
          <View style={{gap:10,marginTop:6}}>
            <Button title={ask.confirm??'Entendi'} kind={ask.danger?'danger':'primary'} onPress={()=>{close();ask.onConfirm?.();}}/>
            {ask.onConfirm&&<Button title={ask.cancel??'Cancelar'} kind="secondary" onPress={close}/>}
          </View>
        </View>
      </View>
    </Modal>}
  </DialogContext.Provider>;
}

const styles=StyleSheet.create({
  title:{fontFamily:display.bold,fontSize:40,lineHeight:42},
  heading:{fontFamily:display.bold,fontSize:24,lineHeight:28},
  number:{fontFamily:display.semi,fontSize:22,lineHeight:28},
  body:{fontSize:16,lineHeight:23},
  strong:{fontSize:16,lineHeight:22,fontWeight:'700'},
  small:{fontSize:14,lineHeight:19},
  iconButton:{width:48,height:48,alignItems:'center',justifyContent:'center'},
  button:{minHeight:52,paddingVertical:13,paddingHorizontal:18,borderRadius:14,borderWidth:1,flexDirection:'row',gap:10,alignItems:'center',justifyContent:'center'},
  card:{borderRadius:18,padding:18,gap:12},
  field:{flexDirection:'row',alignItems:'center',borderWidth:1,borderRadius:12,minHeight:50},
  column:{width:'100%',maxWidth:MAX_WIDTH,alignSelf:'center'},
});
