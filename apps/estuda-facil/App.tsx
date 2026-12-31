import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, Screen, Heading, Body, Card } from '@appfactory/ui';
export default function App(){return <SafeAreaProvider><ThemeProvider primary={"#5661BC"}><Screen><Body muted>APPFACTORY · DESENVOLVIMENTO</Body><Heading>{"Estuda Fácil"}</Heading><Card><Body>{"Flashcards e revisão de conteúdos."}</Body><Body muted>Projeto inicial. As funcionalidades deste aplicativo serão implementadas em uma próxima versão. Não está pronto para publicação.</Body></Card></Screen></ThemeProvider></SafeAreaProvider>;}
