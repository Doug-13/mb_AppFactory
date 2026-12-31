export type TipTopic='treino'|'alimentacao'|'descanso'|'numeros';
export type Tip={id:string;topic:TipTopic;title:string;text:string;source:string};
export type Stat={id:string;value:string;text:string;bars?:{label:string;value:number}[];source:string};
export const SOURCES:Record<string,{name:string;url:string}>;
export const TOPICS:{id:TipTopic;label:string}[];
export const TIPS:Tip[];
export const STATS:Stat[];
export function tipOfDay(now?:number):Tip;
