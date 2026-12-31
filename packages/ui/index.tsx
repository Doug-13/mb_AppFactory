import React,{createContext,useContext} from 'react';
import {Text,View,Pressable,TextInput,StyleSheet,ScrollView,ActivityIndicator,KeyboardAvoidingView,Platform,useColorScheme} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {TextInputProps} from 'react-native';
export type Theme={primary:string;background:string;surface:string;text:string;muted:string;border:string;danger:string};
const light={primary:'#2259B2',background:'#F3F6FA',surface:'#FFFFFF',text:'#16263D',muted:'#52657A',border:'#D8E0EB',danger:'#B42318'};
const dark={primary:'#88B4FF',background:'#111827',surface:'#1E293B',text:'#F1F5F9',muted:'#A8B6CA',border:'#38485E',danger:'#FCA5A5'};
const ThemeContext=createContext<Theme>(light);
export function ThemeProvider({children,primary}:{children:React.ReactNode;primary?:string}){
 const system=useColorScheme(); const theme=system==='dark'?dark:{...light,primary:primary||light.primary};
 return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}
export const useTheme=()=>useContext(ThemeContext);
export function Screen({children}:{children:React.ReactNode}){
 const t=useTheme();return <SafeAreaView style={{flex:1,backgroundColor:t.background}}><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:20,gap:14,paddingBottom:40}}>{children}</ScrollView></KeyboardAvoidingView></SafeAreaView>;
}
export function Heading({children}:{children:React.ReactNode}){const t=useTheme();return <Text accessibilityRole="header" style={{fontSize:30,fontWeight:'800',color:t.text,letterSpacing:-0.8}}>{children}</Text>;}
export function Body({children,muted=false,strong=false}:{children:React.ReactNode;muted?:boolean;strong?:boolean}){const t=useTheme();return <Text style={{fontSize:15,lineHeight:21,color:muted?t.muted:t.text,fontWeight:strong?'700':'400'}}>{children}</Text>;}
export function Card({children}:{children:React.ReactNode}){const t=useTheme();return <View style={{backgroundColor:t.surface,borderColor:t.border,borderWidth:1,borderRadius:18,padding:16,gap:12}}>{children}</View>;}
export function Button({title,onPress,secondary=false,disabled=false,danger=false}:{title:string;onPress:()=>void;secondary?:boolean;disabled?:boolean;danger?:boolean}){
 const t=useTheme();return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={({pressed})=>({minHeight:48,paddingVertical:13,paddingHorizontal:16,borderRadius:12,alignItems:'center',justifyContent:'center',backgroundColor:secondary?t.surface:danger?t.danger:t.primary,borderWidth:secondary?1:0,borderColor:t.border,opacity:disabled?.45:pressed?.7:1})}><Text style={{fontWeight:'700',fontSize:15,color:secondary?t.text:(danger&&t.background==='#111827')||t.primary==='#88B4FF'?'#111827':'#FFFFFF'}}>{title}</Text></Pressable>;
}
export function Field({label,...props}:TextInputProps&{label:string}){const t=useTheme();return <View style={{gap:6}}><Text style={{color:t.text,fontWeight:'600',fontSize:13}}>{label}</Text><TextInput {...props} accessibilityLabel={label} placeholderTextColor={t.muted} style={[{borderWidth:1,borderColor:t.border,backgroundColor:t.surface,color:t.text,borderRadius:11,paddingHorizontal:13,paddingVertical:12,fontSize:16,minHeight:48},props.multiline&&{minHeight:85,textAlignVertical:'top'},props.style]}/></View>;}
export function Loading(){const t=useTheme();return <ActivityIndicator size="large" color={t.primary}/>;}
export function Tabs({items,value,onChange}:{items:{id:string;label:string}[];value:string;onChange:(id:string)=>void}){const t=useTheme();return <View style={{flexDirection:'row',gap:6,backgroundColor:t.surface,borderWidth:1,borderColor:t.border,borderRadius:14,padding:4}}>{items.map(i=><Pressable key={i.id} accessibilityRole="tab" accessibilityState={{selected:i.id===value}} onPress={()=>onChange(i.id)} style={{flex:1,paddingVertical:12,borderRadius:10,alignItems:'center',backgroundColor:i.id===value?t.background:t.surface}}><Text style={{fontWeight:'700',fontSize:13,color:i.id===value?t.primary:t.muted}}>{i.label}</Text></Pressable>)}</View>;}
