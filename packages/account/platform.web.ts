import type {KeyValue} from './logic';
/** Só para a prévia no navegador, que não tem cofre. */
export const storage:KeyValue={
  getItem:async key=>localStorage.getItem(key),
  setItem:async(key,value)=>localStorage.setItem(key,value),
  removeItem:async key=>localStorage.removeItem(key),
};
export function prepareCrypto(){}
