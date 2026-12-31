import React from 'react';
import {Pressable,Switch,Text,View} from 'react-native';
import {needsExactAlarm,openExactAlarmSettings,openSystemSettings,supported} from '@appfactory/reminders';
import {Button,Card,Chips,Page,Stepper,Txt,errorText,useDialog} from '../ui';
import {useNav} from '../nav';
import {useStore} from '../store';
import {useTheme} from '../theme';
import {useReminders} from '../reminders';
import type {ReminderSettings} from '../reminders';
import {WEEKDAYS,timeLabel} from '../format';

const NAMES=['segunda','terça','quarta','quinta','sexta','sábado','domingo'];
const EVERY=[{id:'0',label:'Desligado'},{id:'15',label:'15 dias'},{id:'30',label:'30 dias'},{id:'60',label:'60 dias'}];
export function Reminders(){
  const {settings,permission,change}=useReminders();const {index,student}=useStore();const {back}=useNav();const show=useDialog();const t=useTheme();
  if(!settings)return null;
  const solo=index.mode==='solo',restOn=settings.rest&&(!supported||permission==='granted');
  const save=(patch:Partial<ReminderSettings>)=>void change(patch).catch(e=>show({title:'Não foi possível salvar',text:errorText(e)}));
  const toggle=(d:number)=>save({days:settings.days.includes(d)?settings.days.filter(x=>x!==d):[...settings.days,d].sort()});
  return <Page title="Lembretes" onBack={back}>
    {!supported&&<Txt muted>Os lembretes tocam no aplicativo instalado no celular. Aqui você pode ver como ficam as opções.</Txt>}
    {supported&&permission==='denied'&&<Card><Txt v="heading">As notificações estão bloqueadas</Txt><Txt muted>Libere as notificações do Treino Pro nos ajustes do aparelho para receber os lembretes.</Txt><Button title="Abrir ajustes do aparelho" onPress={()=>void openSystemSettings().catch(()=>{})}/></Card>}
    {solo&&<Card><Txt v="heading">Dias de treino</Txt><Txt muted>Escolha os dias. O lembrete diz qual é o próximo treino e não toca se você já treinou.</Txt>
      <View style={{flexDirection:'row',justifyContent:'space-between'}}>{WEEKDAYS.map((w,d)=>{const on=settings.days.includes(d);return <Pressable key={d} accessibilityRole="checkbox" aria-checked={on} accessibilityLabel={NAMES[d]} onPress={()=>toggle(d)} hitSlop={4} style={{width:'13%',maxWidth:48,minHeight:48,borderRadius:24,alignItems:'center',justifyContent:'center',backgroundColor:on?t.action:t.sunken}}><Text maxFontSizeMultiplier={1.3} style={{fontWeight:'700',fontSize:16,color:on?t.onAction:t.text}}>{w}</Text></Pressable>;})}</View>
      <Stepper label="Horário" value={settings.time} min={0} max={1410} step={30} format={timeLabel} onChange={time=>save({time})}/>
    </Card>}
    {solo&&<Card><Txt v="heading">Refazer as medidas</Txt><Chips items={EVERY} value={String(settings.measures)} onChange={v=>save({measures:Number(v)})}/><Txt v="small" muted>{student?.measures.length?'Conta a partir da última medição, no mesmo horário.':'Começa a contar quando você registrar as primeiras medidas.'}</Txt></Card>}
    <Card><View style={{flexDirection:'row',alignItems:'center',gap:12}}><View style={{flex:1}}><Txt v="heading">Fim do descanso</Txt></View><Switch accessibilityLabel="Avisar o fim do descanso" value={restOn} onValueChange={rest=>save({rest})}/></View><Txt muted>Avisa mesmo com a tela apagada ou em outro app.</Txt>
      {needsExactAlarm&&restOn&&<><Txt v="small" muted>Se o aviso chegar atrasado, permita alarmes exatos para o Treino Pro.</Txt><Button title="Permitir alarmes exatos" kind="secondary" onPress={()=>void openExactAlarmSettings().catch(()=>{})}/></>}
    </Card>
    {!solo&&<Txt muted>Os lembretes de treino e de medidas ficam no celular de cada aluno.</Txt>}
  </Page>;
}
