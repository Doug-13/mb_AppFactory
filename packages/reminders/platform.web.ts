// O navegador não agenda lembretes com a página fechada.
export type Reminder={id:string;at:number;title:string;body:string};
export type Permission='granted'|'denied'|'ask';
export const supported=false;
export function configure(){}
export async function permission():Promise<Permission>{return 'denied';}
export async function requestPermission():Promise<Permission>{return 'denied';}
export async function ensureChannels(){}
export async function openSystemSettings(){}
export async function sync(){}
export const needsExactAlarm=false;
export async function openExactAlarmSettings(){}
