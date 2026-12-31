export type Steps=Record<string,number>;
export type StepsSummary={total:number;days:number;average:number;best:{day:string;count:number}};
export function dayId(at:number):string;
export function dayTime(id:string):number;
export function mergeSteps(old:Steps|undefined,read:Steps):Steps;
export function recentSteps(steps:Steps|undefined,days?:number,now?:number):{at:number;count:number}[];
export function stepsSummary(steps:Steps|undefined,prefix?:string):StepsSummary|null;
