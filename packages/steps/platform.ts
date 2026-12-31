import {Linking,Platform} from 'react-native';
import {SdkAvailabilityStatus,aggregateGroupByPeriod,getGrantedPermissions,getSdkStatus,initialize,openHealthConnectSettings,requestPermission} from 'react-native-health-connect';

/** ready: pode pedir permissão. install: falta instalar ou atualizar o Health Connect. none: aparelho sem suporte. */
export type Status='ready'|'install'|'none';
const STORE='com.google.android.apps.healthdata';
const PERMISSION={accessType:'read',recordType:'Steps'} as const;
const allowed=(list:unknown[])=>list.some(p=>{const x=p as {accessType?:string;recordType?:string};return x.accessType===PERMISSION.accessType&&x.recordType===PERMISSION.recordType;});

export async function status():Promise<Status>{
  if(Platform.OS!=='android')return 'none';
  try{
    const s=await getSdkStatus();
    if(s===SdkAvailabilityStatus.SDK_AVAILABLE)return await initialize()?'ready':'none';
    return s===SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED?'install':'none';
  }catch{return 'none';}
}
export async function granted(){return allowed(await getGrantedPermissions());}
export async function request(){return allowed(await requestPermission([PERMISSION]));}
/** Total de cada dia do calendário do aparelho, já sem repetir passos contados por dois apps. Chave: AAAA-MM-DD. */
export async function readDays(days:number):Promise<Record<string,number>>{
  const now=new Date(),from=new Date(now.getFullYear(),now.getMonth(),now.getDate()-days+1);
  const list=await aggregateGroupByPeriod({recordType:'Steps',timeRangeFilter:{operator:'between',startTime:from.toISOString(),endTime:now.toISOString()},timeRangeSlicer:{period:'DAYS',length:1}});
  return Object.fromEntries(list.map(x=>[x.startTime.slice(0,10),x.result.COUNT_TOTAL]));
}
export async function openSettings(){openHealthConnectSettings();}
export async function openStore(){await Linking.openURL('market://details?id='+STORE);}
