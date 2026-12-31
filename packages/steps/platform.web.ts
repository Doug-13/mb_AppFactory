// O navegador não tem acesso aos passos do celular.
export type Status='ready'|'install'|'none';
export async function status():Promise<Status>{return 'none';}
export async function granted(){return false;}
export async function request(){return false;}
export async function readDays():Promise<Record<string,number>>{return {};}
export async function openSettings(){}
export async function openStore(){}
