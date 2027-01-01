import React,{createContext,useCallback,useContext,useEffect,useMemo,useState} from 'react';
import {AppState,Image,Platform} from 'react-native';
import type {StyleProp,ViewStyle} from 'react-native';
import mobileAds,{AdsConsent,AdsConsentPrivacyOptionsRequirementStatus,BannerAd,BannerAdSize,MaxAdContentRating,NativeAd,NativeAdView,NativeAsset,NativeAssetType,NativeMediaAspectRatio,NativeMediaView,TestIds} from 'react-native-google-mobile-ads';

export type AdUnits={native:string;banner:string};
/** O que o cartão precisa para desenhar o anúncio. Nem todo anunciante preenche tudo. */
export type AdContent={headline:string;body:string;action:string;advertiser:string;icon:string|null};
export type LoadedAd={content:AdContent;raw:NativeAd};

/** Só o build da loja usa os blocos reais (EXPO_PUBLIC_ADS=real). Todo o resto mostra anúncios de teste do Google. */
export const REAL_ADS=!__DEV__&&process.env.EXPO_PUBLIC_ADS==='real';
const KEEP=5*60_000,RETRY=60_000,LIMIT=12_000;

let preparing:Promise<boolean>|null=null,retryAt=0;
/** Pede o consentimento onde a lei exige e liga o SDK. Falhou: tenta de novo mais tarde. */
function prepare():Promise<boolean>{
  if(Platform.OS!=='android')return Promise.resolve(false);
  preparing??=(async()=>{
    try{await AdsConsent.gatherConsent();}catch{/* sem internet ou sem mensagem publicada no AdMob: vale a última resposta */}
    const allowed=await AdsConsent.getConsentInfo().then(i=>i.canRequestAds,()=>false);
    if(!allowed&&REAL_ADS)return false;
    await mobileAds().setRequestConfiguration({maxAdContentRating:MaxAdContentRating.PG});
    await mobileAds().initialize();
    return true;
  })().catch(()=>false).then(ok=>{if(!ok){preparing=null;retryAt=Date.now()+RETRY;}return ok;});
  return preparing;
}

/** Um anúncio por lugar do app. Trocar de aba e voltar mostra o mesmo por alguns minutos, em vez de pedir outro. */
type Slot={ad:LoadedAd|null;at:number;retryAt:number;loading:Promise<LoadedAd|null>|null};
const slots=new Map<string,Slot>();
const slotOf=(id:string)=>{let s=slots.get(id);if(!s)slots.set(id,s={ad:null,at:0,retryAt:0,loading:null});return s;};
const current=(s:Slot)=>s.ad&&Date.now()-s.at<KEEP?s.ad:null;
const paused=(s:Slot)=>Date.now()<Math.max(s.retryAt,retryAt);

function load(s:Slot,unit:string):Promise<LoadedAd|null>{
  s.loading??=(async()=>{
    if(!await prepare())return null;
    const request=NativeAd.createForAdRequest(REAL_ADS?unit:TestIds.NATIVE,{aspectRatio:NativeMediaAspectRatio.LANDSCAPE,startVideoMuted:true}).then(raw=>{
      s.ad?.raw.destroy();
      s.ad={raw,content:{headline:raw.headline,body:raw.body??'',action:raw.callToAction??'',advertiser:raw.advertiser||raw.store||'',icon:raw.icon?.url??null}};s.at=Date.now();
      return s.ad;
    });
    // No Android, a biblioteca não avisa quando não há anúncio, por isso o limite de tempo.
    return Promise.race([request,new Promise<null>(done=>setTimeout(()=>done(null),LIMIT))]);
  })().catch(()=>null).then(ad=>{s.loading=null;if(!ad)s.retryAt=Date.now()+RETRY;return ad;});
  return s.loading;
}

const Units=createContext<AdUnits|null>(null);
export function AdsProvider({units,children}:{units:AdUnits;children:React.ReactNode}){return <Units.Provider value={units}>{children}</Units.Provider>;}

/** waiting: reserve o espaço, para o anúncio não empurrar os botões na hora do toque. */
export function useNativeAd(place:string):{ad:LoadedAd|null;waiting:boolean}{
  const units=useContext(Units);const slot=slotOf(place);
  const [ad,setAd]=useState(()=>current(slot));
  const [waiting,setWaiting]=useState(()=>!ad&&!!units&&Platform.OS==='android'&&!paused(slot));
  useEffect(()=>{
    if(!waiting||!units)return;
    let on=true;
    void load(slot,units.native).then(x=>{if(on){setAd(x);setWaiting(false);}});
    return()=>{on=false;};
  },[slot,units,waiting]);
  return {ad,waiting};
}

/** Tudo que é do anúncio fica aqui dentro. O Google acrescenta o AdChoices no canto superior direito. */
export function AdFrame({ad,style,children}:{ad:LoadedAd;style?:StyleProp<ViewStyle>;children:React.ReactNode}){return <NativeAdView nativeAd={ad.raw} style={style}>{children}</NativeAdView>;}
const ASSETS={headline:NativeAssetType.HEADLINE,body:NativeAssetType.BODY,action:NativeAssetType.CALL_TO_ACTION,advertiser:NativeAssetType.ADVERTISER};
/** children precisa ser um único Text, sem onPress: quem trata o toque é o SDK. */
export function AdText({asset,ad,children}:{asset:keyof typeof ASSETS;ad:LoadedAd;children:React.ReactElement}){
  const type=asset==='advertiser'&&!ad.raw.advertiser?NativeAssetType.STORE:ASSETS[asset];
  return <NativeAsset assetType={type}>{children}</NativeAsset>;
}
export function AdIcon({ad,size}:{ad:LoadedAd;size:number}){return ad.content.icon?<NativeAsset assetType={NativeAssetType.ICON}><Image source={{uri:ad.content.icon}} style={{width:size,height:size,borderRadius:size*.22}}/></NativeAsset>:null;}
/** O Google exige pelo menos 120 x 120 para servir vídeo. A imagem aparece inteira, sem corte. */
export function AdMedia({style}:{ad:LoadedAd;style:StyleProp<ViewStyle>}){return <NativeMediaView resizeMode="contain" style={style}/>;}

/** Banner discreto, para o fim de uma tela com rolagem. Some se não houver anúncio. */
export function Banner({width,maxHeight=100}:{width:number;maxHeight?:number}){
  const units=useContext(Units);const [on,setOn]=useState(false);
  useEffect(()=>{
    if(!units||Platform.OS!=='android'||Date.now()<retryAt)return;
    let alive=true;void prepare().then(ok=>{if(alive)setOn(ok);});return()=>{alive=false;};
  },[units]);
  if(!on||!units||width<300)return null;
  return <BannerAd unitId={REAL_ADS?units.banner:TestIds.BANNER} size={BannerAdSize.INLINE_ADAPTIVE_BANNER} width={Math.floor(width)} maxHeight={maxHeight} onAdFailedToLoad={()=>setOn(false)}/>;
}

/** Em alguns países, a pessoa precisa poder mudar a resposta sobre privacidade dos anúncios. */
export function useAdPrivacy():{required:boolean;open:()=>Promise<void>}{
  const [required,setRequired]=useState(false);
  const check=useCallback(()=>{if(Platform.OS==='android')void AdsConsent.getConsentInfo().then(i=>setRequired(i.privacyOptionsRequirementStatus===AdsConsentPrivacyOptionsRequirementStatus.REQUIRED),()=>{});},[]);
  useEffect(()=>{check();const sub=AppState.addEventListener('change',s=>{if(s==='active')check();});return()=>sub.remove();},[check]);
  return useMemo(()=>({required,open:async()=>{await AdsConsent.showPrivacyOptionsForm();check();}}),[required,check]);
}
