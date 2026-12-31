import type {SupabaseClient} from '@supabase/supabase-js';
import type {Remote,RemoteRow} from './sync';
const TIMEOUT=20000;
/** Sem limite, uma rede ruim deixaria o app esperando para sempre. */
async function limited<T>(job:(signal:AbortSignal)=>PromiseLike<{data:T;error:unknown}>):Promise<T>{
  const abort=new AbortController();const timer=setTimeout(()=>abort.abort(),TIMEOUT);
  try{const {data,error}=await job(abort.signal);if(error)throw error;return data;}finally{clearTimeout(timer);}
}
/** Registros de um app na conta conectada. O banco só devolve e aceita os da própria pessoa. */
export function recordRemote(client:SupabaseClient,app:string):Remote{
  return {
    pull:async cursor=>(await limited(signal=>client.from('app_records').select('key,data,deleted,seq').eq('app',app).gt('seq',cursor).order('seq').limit(500).abortSignal(signal))??[]) as RemoteRow[],
    push:async rows=>{await limited(signal=>client.from('app_records').upsert(rows.map(r=>({app,key:r.key,data:r.data,deleted:r.deleted})),{onConflict:'user_id,app,key'}).abortSignal(signal));},
  };
}
