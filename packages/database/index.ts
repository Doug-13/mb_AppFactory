import Storage from 'expo-sqlite/kv-store';
export async function readJson<T>(key:string, fallback:T):Promise<T>{
  const value=await Storage.getItem(key);
  return value===null?fallback:JSON.parse(value) as T;
}
export async function writeJson<T>(key:string,value:T):Promise<void>{
  await Storage.setItem(key,JSON.stringify(value));
}
export async function removeKey(key:string):Promise<void>{
  await Storage.removeItem(key);
}
