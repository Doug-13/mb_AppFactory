import React,{useCallback,useEffect,useState} from 'react';
import {ActivityIndicator,Pressable,ScrollView,StatusBar,Text,View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg,{Path} from 'react-native-svg';
import {accountErrorText,useAccount} from '@appfactory/account';
import {readJson,writeJson} from '@appfactory/database';
import {Button,Page,Txt,useDialog} from '../ui';
import {LogoMark} from '../Logo';
import {useStore} from '../store';
import {MIN_AGE,PolicyLink} from '../Privacy';
import {BRAND,NightArea,useTheme} from '../theme';

const KEY='treino-pro:signin:v2';
/** O app só abre depois do login ou de a pessoa aceitar o aviso de seguir sem conta. Ao sair da conta, pergunta de novo. */
export function useSignInGate(){
  const {google,status}=useAccount();
  const [skipped,setSkipped]=useState<boolean|null>(null);
  useEffect(()=>{let alive=true;readJson<boolean>(KEY,false).catch(()=>false).then(v=>{if(alive)setSkipped(v===true);});return()=>{alive=false;};},[]);
  // Se a gravação falhar, a pergunta só volta a aparecer na próxima abertura.
  const save=useCallback((v:boolean)=>{setSkipped(v);void writeJson(KEY,v).catch(()=>{});},[]);
  useEffect(()=>{if(skipped&&status==='signedIn')save(false);},[skipped,status,save]);
  return {pending:google&&(skipped===null||status==='loading'),open:google&&skipped===false&&status==='signedOut',skip:useCallback(()=>save(true),[save])};
}

export function SignIn({onSkip}:{onSkip:()=>void}){return <NightArea value={true}><Content onSkip={onSkip}/></NightArea>;}
function Content({onSkip}:{onSkip:()=>void}){
  const {signInWithGoogle}=useAccount();const t=useTheme();const inset=useSafeAreaInsets();
  const show=useDialog();const {index}=useStore();const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  async function enter(){
    if(busy)return;setBusy(true);setError('');
    try{await signInWithGoogle();}catch(e){setError(accountErrorText(e));}
    setBusy(false);
  }
  const warn=()=>show({title:'Seu histórico pode ser perdido',text:'Sem conta, treinos, medidas e evolução ficam só neste aparelho. Se você trocar de celular, perder o aparelho ou desinstalar o app, não há como recuperar.',confirm:'Entendi, continuar sem conta',cancel:'Voltar',onConfirm:onSkip});
  return <View style={{flex:1,backgroundColor:BRAND.ink,paddingTop:inset.top,paddingBottom:inset.bottom,paddingLeft:inset.left,paddingRight:inset.right}}>
    <StatusBar barStyle="light-content"/>
    <ScrollView contentContainerStyle={{flexGrow:1,justifyContent:'center',padding:24}}>
      <View style={{width:'100%',maxWidth:520,alignSelf:'center',gap:12}}>
        <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{marginBottom:16}}><LogoMark size={96}/></View>
        <Txt v="title" style={{fontSize:44,lineHeight:46}}>Entre no Treino Pro</Txt>
        <Txt muted style={{fontSize:18,lineHeight:26}}>Seus treinos, medidas e evolução ficam salvos na sua conta e voltam se você trocar de celular.</Txt>
        <View style={{gap:12,marginTop:24}}>
          {!!error&&<View accessibilityLiveRegion="polite"><Txt color={t.danger}>{error}</Txt></View>}
          <GoogleButton busy={busy} onPress={()=>void enter()}/>
          <Button title="Continuar sem conta" kind="secondary" disabled={busy} onPress={warn}/>
        </View>
        <Txt v="small" muted style={{marginTop:12}}>{index.mode?'O que você já registrou neste aparelho vai junto para a conta.':'A mesma conta vale para todos os nossos apps.'} Para maiores de {MIN_AGE} anos.</Txt>
        <PolicyLink/>
      </View>
    </ScrollView>
  </View>;
}
/** Primeira entrada neste aparelho: busca o histórico antes de abrir, para não parecer que ele sumiu. */
export function Restoring(){
  const {restore,retry}=useStore();const {signOut}=useAccount();const t=useTheme();
  if(restore==='failed')return <Page footer={<><Button title="Tentar de novo" onPress={retry}/><Button title="Sair da conta" kind="secondary" onPress={()=>void signOut().catch(()=>{})}/></>}>
    <Txt v="title">Não consegui buscar seu histórico</Txt><Txt muted>Confira a internet e tente de novo. Nada foi apagado, nem na conta nem neste aparelho.</Txt>
  </Page>;
  return <View style={{flex:1,alignItems:'center',justifyContent:'center',gap:16,padding:24,backgroundColor:t.background}}><ActivityIndicator size="large" color={t.text}/><Txt muted>Buscando seu histórico...</Txt></View>;
}
/** Cores e símbolo seguem o padrão do Google para botões de login. */
function GoogleButton({busy,onPress}:{busy:boolean;onPress:()=>void}){
  const title=busy?'Aguarde...':'Continuar com Google';
  return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{disabled:busy}} disabled={busy} onPress={onPress} style={({pressed})=>({minHeight:52,paddingVertical:13,paddingHorizontal:18,borderRadius:14,flexDirection:'row',gap:12,alignItems:'center',justifyContent:'center',backgroundColor:'#FFFFFF',opacity:busy?.6:pressed?.8:1})}>
    <Svg width={20} height={20} viewBox="0 0 48 48">
      <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
      <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
      <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
      <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
    </Svg>
    <Text style={{fontWeight:'700',fontSize:16,color:'#1F1F1F',flexShrink:1}}>{title}</Text>
  </Pressable>;
}
