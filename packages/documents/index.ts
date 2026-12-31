import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
export async function createAndSharePdf(html:string):Promise<string>{
 const file=await Print.printToFileAsync({html});
 if(await Sharing.isAvailableAsync()){
   await Sharing.shareAsync(file.uri,{mimeType:'application/pdf',dialogTitle:'Compartilhar PDF',UTI:'com.adobe.pdf'});
 }else{throw new Error('Compartilhamento não disponível neste dispositivo.');}
 return file.uri;
}
