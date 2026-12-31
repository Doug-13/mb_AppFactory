import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, Screen, Heading, Body, Card } from '@appfactory/ui';
export default function App(){return <SafeAreaProvider><ThemeProvider primary={"#217B52"}><Screen><Body muted>APPFACTORY · DESENVOLVIMENTO</Body><Heading>{"Compra Inteligente"}</Heading><Card><Body>{"Listas e planejamento de compras."}</Body><Body muted>Projeto inicial. As funcionalidades deste aplicativo serão implementadas em uma próxima versão. Não está pronto para publicação.</Body></Card></Screen></ThemeProvider></SafeAreaProvider>;}
