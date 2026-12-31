import type {Measure,Session} from './index';
/** null: o aluno não autorizou. */
export type SharedStudent={user:string;name:string;sessions:Session[]|null;measures:Measure[]|null};
export function normalizeGymCode(text:string):string;
export function isGymCode(text:string):boolean;
export function showGymCode(code:string):string;
export function inviteText(name:string,code:string):string;
export function gymErrorText(error:unknown):string;
export function cleanShared(data:unknown):SharedStudent;
