import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, Screen, Heading, Body, Card } from '@appfactory/ui';
export default function App(){return <SafeAreaProvider><ThemeProvider primary={"#B95015"}><Screen><Body muted>APPFACTORY · DESENVOLVIMENTO</Body><Heading>{"ConstruCalc"}</Heading><Card><Body>{"Estimativas de materiais de construção."}</Body><Body muted>Projeto inicial. As funcionalidades deste aplicativo serão implementadas em uma próxima versão. Não está pronto para publicação.</Body></Card></Screen></ThemeProvider></SafeAreaProvider>;}
