import type {Student} from './index';
export type Consent = {at:number;by:'self'|'coach';v:number};
export const VERSION:number;
export function hasConsent(student:Student|null|undefined):boolean;
export function authorize(student:Student,by:Consent['by'],now?:number):Student;
export function withdraw(student:Student):Student;
export function withoutMeasures<T extends {measures:unknown[]}>(payload:T):T;
export function latest(a?:Consent,b?:Consent):Consent|undefined;
