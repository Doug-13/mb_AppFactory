import type {RefObject} from 'react';
import type {View} from 'react-native';
import * as Sharing from 'expo-sharing';
import {captureRef} from 'react-native-view-shot';

export const canShare=true;
/** Transforma a tela em uma imagem JPG do tamanho pedido, em pixels, e abre o envio do sistema. */
export async function shareView(view:RefObject<View|null>,size:{width:number;height:number},title:string){
  if(!await Sharing.isAvailableAsync())throw new Error('Este aparelho não permite compartilhar imagens.');
  // O arquivo fica na área temporária: o app que recebe pode lê-lo depois que esta função termina.
  const uri=await captureRef(view,{format:'jpg',quality:.93,result:'tmpfile',...size});
  await Sharing.shareAsync(uri.startsWith('file:')?uri:'file://'+uri,{mimeType:'image/jpeg',dialogTitle:title,UTI:'public.jpeg'});
}
