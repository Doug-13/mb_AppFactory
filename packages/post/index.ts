import * as ImagePicker from 'expo-image-picker';
export {canShare,shareView} from './platform';
export {Mover} from './Mover';
export {MIN_SCALE,MAX_SCALE,clampPlace,cornerPlace,freeSpot,rectOf} from './place';
export type {Place,Size} from './place';

export type Photo={uri:string;width:number;height:number};
const first=(r:ImagePicker.ImagePickerResult):Photo|null=>{const a=r.canceled?null:r.assets?.[0];return a?{uri:a.uri,width:a.width,height:a.height}:null;};
/** Escolha pelo seletor do sistema: o app só recebe a foto escolhida e não pede acesso à galeria. null se a pessoa desistir. */
export async function pickPhoto(){return first(await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],quality:.9}));}
/** 'denied' quando a pessoa não libera a câmera. */
export async function takePhoto():Promise<Photo|null|'denied'>{
  if(!(await ImagePicker.requestCameraPermissionsAsync()).granted)return 'denied';
  return first(await ImagePicker.launchCameraAsync({mediaTypes:['images'],quality:.9}));
}
