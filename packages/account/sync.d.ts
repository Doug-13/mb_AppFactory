export type RecordRow={key:string;data:unknown;deleted:boolean};
export type RemoteRow=RecordRow&{seq:number};
export type Records=Map<string,unknown>;
/** cursor: último número lido do servidor. synced: conteúdo que o servidor já tem, por chave. */
export type SyncMeta={cursor:number;synced:Record<string,string>;orphans:Record<string,unknown>};
export type Remote={pull(cursor:number):Promise<RemoteRow[]>;push(rows:RecordRow[]):Promise<void>};
export function emptyMeta():SyncMeta;
export function fingerprint(data:unknown):string;
export function pullAll(remote:Remote,cursor:number):Promise<RemoteRow[]>;
export function applyRemote(local:Records,meta:SyncMeta,rows:RemoteRow[]):{records:Records;meta:SyncMeta;changed:boolean};
export function pendingRows(local:Records,meta:SyncMeta):RecordRow[];
export function markPushed(meta:SyncMeta,rows:RecordRow[]):SyncMeta;
export function batches(rows:RecordRow[],size?:number):RecordRow[][];
