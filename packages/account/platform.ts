import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import {chunkedStore} from './logic';
/** Sessão guardada no cofre do Android (Keystore) ou no Keychain do iOS. */
export const storage=chunkedStore({
  getItem:key=>SecureStore.getItemAsync(key),
  setItem:(key,value)=>SecureStore.setItemAsync(key,value),
  removeItem:key=>SecureStore.deleteItemAsync(key),
});
/** O Hermes não traz WebCrypto. Sem isto o Supabase usaria Math.random no login pelo navegador. */
export function prepareCrypto(){
  const g=globalThis as unknown as {crypto?:{getRandomValues?:unknown;subtle?:unknown}};
  if(g.crypto?.getRandomValues&&g.crypto.subtle)return;
  const digest=(algorithm:string|{name:string},data:BufferSource)=>Crypto.digest((typeof algorithm==='string'?algorithm:algorithm.name) as Crypto.CryptoDigestAlgorithm,data);
  Object.defineProperty(globalThis,'crypto',{configurable:true,writable:true,value:{getRandomValues:g.crypto?.getRandomValues??Crypto.getRandomValues,randomUUID:Crypto.randomUUID,subtle:g.crypto?.subtle??{digest}}});
}
