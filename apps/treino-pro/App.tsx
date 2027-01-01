import React,{useEffect,useState} from 'react';
import {ActivityIndicator,View} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import {useFonts} from 'expo-font';
import {BarlowCondensed_600SemiBold} from '@expo-google-fonts/barlow-condensed/600SemiBold';
import {BarlowCondensed_700Bold} from '@expo-google-fonts/barlow-condensed/700Bold';
import {AccountProvider} from '@appfactory/account';
import {AdsProvider} from '@appfactory/advertising';
import {AppearanceProvider} from '@appfactory/appearance';
import {DialogProvider,Page,Txt} from './src/ui';
import {NavProvider,useNav} from './src/nav';
import {StoreProvider,useStore} from './src/store';
import {RemindersProvider} from './src/reminders';
import {useTheme} from './src/theme';
import {Restoring,SignIn,useSignInGate} from './src/screens/SignIn';
import {Welcome} from './src/screens/Welcome';
import {Roster} from './src/screens/Roster';
import {StudentArea} from './src/screens/StudentArea';
import type {TabId} from './src/screens/StudentArea';
import {Profile} from './src/screens/Profile';
import {WorkoutEditor} from './src/screens/WorkoutEditor';
import {SessionScreen} from './src/screens/SessionScreen';
import {SessionDone} from './src/screens/SessionDone';
import {MeasureForm} from './src/screens/MeasureForm';
import {Settings} from './src/screens/Settings';
import {Reminders} from './src/screens/Reminders';
import {TipsPage} from './src/screens/Tips';
import {ActivityForm} from './src/screens/ActivityForm';
import {YearReport} from './src/screens/YearReport';
import {StepsPage} from './src/screens/Steps';
import {Gyms} from './src/screens/Gyms';
import {GymPanel} from './src/screens/GymPanel';
import {GymStudent} from './src/screens/GymStudent';
import {PostScreen} from './src/screens/PostScreen';
import {StepsProvider} from './src/steps';
import units from './ads.json';

void SplashScreen.preventAutoHideAsync().catch(()=>{});

function Main(){
  const {owner,restore,loaded,failure,index,student}=useStore();
  const {route,reset}=useNav();
  const [tab,setTab]=useState<TabId>('today');
  const t=useTheme();
  const signIn=useSignInGate();
  const ready=loaded&&!signIn.pending;
  useEffect(()=>{if(ready||failure||restore!=='idle')void SplashScreen.hideAsync().catch(()=>{});},[ready,failure,restore]);
  useEffect(()=>reset(),[owner]);
  useEffect(()=>setTab('today'),[student?.id]);
  if(failure)return <Page title="Não foi possível abrir seus dados"><Txt>{failure}</Txt><Txt muted>Feche e abra o aplicativo de novo. Nada do que você salvou foi apagado.</Txt></Page>;
  if(restore!=='idle')return <Restoring/>;
  if(!ready)return <View style={{flex:1,justifyContent:'center',backgroundColor:t.background}}><ActivityIndicator size="large" color={t.text}/></View>;
  if(signIn.open)return <SignIn onSkip={signIn.skip}/>;
  if(!index.mode)return <Welcome/>;
  if(route?.name==='settings')return <Settings/>;
  if(route?.name==='reminders')return <Reminders/>;
  if(route?.name==='tips')return <TipsPage/>;
  if(route?.name==='gyms')return <Gyms/>;
  if(route?.name==='gym')return <GymPanel id={route.id}/>;
  if(route?.name==='gymStudent')return <GymStudent gym={route.gym} user={route.user}/>;
  if(route?.name==='profile'&&(route.create||student))return <Profile create={!!route.create}/>;
  if(student){
    if(route?.name==='workout')return <WorkoutEditor index={route.index}/>;
    if(route?.name==='session')return <SessionScreen/>;
    if(route?.name==='done')return <SessionDone sessionId={route.sessionId} fresh={!!route.fresh}/>;
    if(route?.name==='measure')return <MeasureForm/>;
    if(route?.name==='activity')return <ActivityForm key={String(route.saved)} id={route.id} saved={route.saved}/>;
    if(route?.name==='year')return <YearReport/>;
    if(route?.name==='steps')return <StepsPage/>;
    if(route?.name==='post')return <PostScreen source={route.source}/>;
    if(route?.name==='student'||index.mode==='solo')return <StudentArea tab={tab} setTab={setTab}/>;
  }
  return <Roster/>;
}
export default function App(){
  const [ready,error]=useFonts({BarlowCondensed_600SemiBold,BarlowCondensed_700Bold});
  if(!ready&&!error)return null;
  return <SafeAreaProvider><AppearanceProvider><AccountProvider scheme="appfactory-treino-pro"><StoreProvider><RemindersProvider><StepsProvider><NavProvider><DialogProvider><AdsProvider units={units}><Main/></AdsProvider></DialogProvider></NavProvider></StepsProvider></RemindersProvider></StoreProvider></AccountProvider></AppearanceProvider></SafeAreaProvider>;
}
