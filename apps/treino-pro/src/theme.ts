import {createContext,useContext} from 'react';
import {useAppearance} from '@appfactory/appearance';

const light={dark:false,background:'#F1F2F4',surface:'#FFFFFF',sunken:'#E6E8EC',text:'#15181D',muted:'#59616D',border:'#D9DDE3',action:'#15181D',onAction:'#FFFFFF',danger:'#B3261E',good:'#14713A',line:'#1F5FD0'};
const dark={dark:true,background:'#111418',surface:'#1D2126',sunken:'#2A2F36',text:'#F3F4F6',muted:'#A9B1BD',border:'#363C45',action:'#F3F4F6',onAction:'#15181D',danger:'#FF8A80',good:'#6FD394',line:'#6C9FFF'};
export type Theme=typeof light;
const Night=createContext(false);
/** Tudo aqui dentro usa o tema escuro, qualquer que seja a escolha da pessoa. */
export const NightArea=Night.Provider;
export function useTheme():Theme{const {scheme}=useAppearance();return useContext(Night)||scheme==='dark'?dark:light;}
/** Cor da marca. Ao trocar, gere de novo os arquivos de assets e a cor da notificação em app.json. */
export const BRAND={fill:'#B8FF2C',ink:'#111418'};

/** Cada letra de treino tem a cor de uma anilha olímpica. */
const PLATES=[
  {fill:'#D7352B',ink:'#FFFFFF'},
  {fill:'#1F5FD0',ink:'#FFFFFF'},
  {fill:'#F2B705',ink:'#15181D'},
  {fill:'#15803D',ink:'#FFFFFF'},
  {fill:'#7A828E',ink:'#FFFFFF'},
  {fill:'#8B3FBF',ink:'#FFFFFF'},
  {fill:'#C2571A',ink:'#FFFFFF'},
];
export const plateOf=(letter:string)=>PLATES[Math.max(0,letter.charCodeAt(0)-65)%PLATES.length]!;
export const display={bold:'BarlowCondensed_700Bold',semi:'BarlowCondensed_600SemiBold'};
