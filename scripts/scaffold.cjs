const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const catalog=require('./catalog.json');
const quote=require('../apps/orcamento-pro/package.json');
const common={expo:quote.dependencies.expo,react:quote.dependencies.react,'react-native':quote.dependencies['react-native'],'react-native-safe-area-context':quote.dependencies['react-native-safe-area-context'],'@appfactory/ui':'0.1.0'};
const write=(dir,name,content)=>{const p=path.join(dir,name);if(!fs.existsSync(p))fs.writeFileSync(p,typeof content==='string'?content:JSON.stringify(content,null,2)+'\n');};
for (const app of catalog){
 const dir=path.join(root,'apps',app.slug);
 fs.mkdirSync(dir,{recursive:true});
 const id='com.douglasmello.appfactory.'+app.slug.replace(/-/g,'');
 write(dir,'package.json',{name:'@appfactory/'+app.slug,version:'0.1.0',private:true,main:'index.js',scripts:{start:'expo start',android:'expo run:android',export:'expo export --platform android'},dependencies:common});
 write(dir,'index.js',"import { registerRootComponent } from 'expo';\nimport App from './App';\nregisterRootComponent(App);\n");
 write(dir,'app.json',{expo:{name:app.name,slug:app.slug,version:'0.1.0',orientation:'portrait',userInterfaceStyle:'automatic',android:{package:id,versionCode:1},ios:{bundleIdentifier:id,buildNumber:'1'},plugins:app.status==='mvp'?['expo-sqlite']:[]}});
 write(dir,'tsconfig.json',{extends:'expo/tsconfig.base',compilerOptions:{strict:true,noEmit:true},include:['App.tsx','../../packages/**/*.ts','../../packages/**/*.tsx']});
 write(dir,'metro.config.js',"const { getDefaultConfig } = require('expo/metro-config');\nmodule.exports = getDefaultConfig(__dirname);\n");
 write(dir,'eas.json',{cli:{version:'>= 12.0.0'},build:{preview:{distribution:'internal',android:{buildType:'apk'}},production:{android:{buildType:'app-bundle'}}}});
 if(app.status!=='mvp')write(dir,'App.tsx',`import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, Screen, Heading, Body, Card } from '@appfactory/ui';
export default function App(){return <SafeAreaProvider><ThemeProvider primary={${JSON.stringify(app.color)}}><Screen><Body muted>APPFACTORY · DESENVOLVIMENTO</Body><Heading>{${JSON.stringify(app.name)}}</Heading><Card><Body>{${JSON.stringify(app.description)}}</Body><Body muted>Projeto inicial. As funcionalidades deste aplicativo serão implementadas em uma próxima versão. Não está pronto para publicação.</Body></Card></Screen></ThemeProvider></SafeAreaProvider>;}
`);
}
