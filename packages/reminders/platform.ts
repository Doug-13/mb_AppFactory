import {Linking,Platform} from 'react-native';
import * as Notifications from 'expo-notifications';

/**
 * Lembretes agendados no próprio aparelho, sem servidor. O app precisa de expo-notifications.
 * Cada lembrete tem um grupo; sincronizar um grupo troca só os lembretes dele.
 */
export type Reminder={id:string;at:number;title:string;body:string};
export type Permission='granted'|'denied'|'ask';
export const supported=true;
const PREFIX='appfactory:';

/** Com o app aberto, mostra só os grupos informados. Chame uma vez, ao iniciar. */
export function configure(showWhileOpen:(group:string)=>boolean){
  Notifications.setNotificationHandler({handleNotification:async n=>{
    const show=showWhileOpen(n.request.identifier.split(':')[1]??'');
    return {shouldShowBanner:show,shouldShowList:show,shouldPlaySound:show,shouldSetBadge:false};
  }});
}
const read=(p:Notifications.NotificationPermissionsStatus):Permission=>p.granted?'granted':p.canAskAgain?'ask':'denied';
export async function permission():Promise<Permission>{return read(await Notifications.getPermissionsAsync());}
/** O Android 13 ou mais novo só mostra o pedido depois que existe um canal. */
export async function requestPermission(channels:{group:string;name:string;urgent?:boolean}[]):Promise<Permission>{
  await ensureChannels(channels);
  return read(await Notifications.requestPermissionsAsync());
}
export async function ensureChannels(channels:{group:string;name:string;urgent?:boolean}[]){
  if(Platform.OS!=='android')return;
  for(const c of channels)await Notifications.setNotificationChannelAsync(c.group,{name:c.name,importance:c.urgent?Notifications.AndroidImportance.HIGH:Notifications.AndroidImportance.DEFAULT,vibrationPattern:c.urgent?[0,350,150,350]:undefined});
}
export async function openSystemSettings(){await Linking.openSettings();}

let queue:Promise<unknown>=Promise.resolve();
/** Troca todos os lembretes do grupo. Sem permissão, apenas limpa. As chamadas rodam uma por vez. */
export function sync(group:string,reminders:Reminder[]):Promise<void>{
  const job=async()=>{
    const old=(await Notifications.getAllScheduledNotificationsAsync()).filter(n=>n.identifier.startsWith(PREFIX+group+':'));
    for(const n of old)await Notifications.cancelScheduledNotificationAsync(n.identifier);
    if(!reminders.length||await permission()!=='granted')return;
    for(const r of reminders)if(r.at>Date.now())await Notifications.scheduleNotificationAsync({identifier:PREFIX+group+':'+r.id,content:{title:r.title,body:r.body,sound:true},trigger:{type:Notifications.SchedulableTriggerInputTypes.DATE,date:r.at,channelId:group}});
  };
  const run=queue.then(job,job);queue=run.catch(()=>{});return run;
}
/** Sem esta permissão, o Android 14 ou mais novo pode atrasar avisos curtos. O app precisa declarar SCHEDULE_EXACT_ALARM. */
export const needsExactAlarm=Platform.OS==='android'&&Number(Platform.Version)>=31;
export async function openExactAlarmSettings(){try{await Linking.sendIntent('android.settings.REQUEST_SCHEDULE_EXACT_ALARM');}catch{await Linking.openSettings();}}
