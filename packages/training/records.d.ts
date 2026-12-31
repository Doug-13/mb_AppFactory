import type {Student} from './index';
export type Profile={mode:'solo'|'coach'|null;ownerName:string;soloId:string|null};
export type Data=Profile&{students:Student[]};
export function toRecords(data:Data):Map<string,unknown>;
/** orphans: registros cujo aluno ainda não chegou e tipos que esta versão não conhece. */
export function fromRecords(records:Map<string,unknown>):{data:Data;orphans:Record<string,unknown>};
export function combine(base:Data,extra:Data):{data:Data;moved:{from:string;to:string}|null};
