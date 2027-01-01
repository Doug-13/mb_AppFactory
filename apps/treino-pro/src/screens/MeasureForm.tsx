import React,{useState} from 'react';
import {View} from 'react-native';
import {METRICS,formatNumber,metricHistory,newId,parseNumber} from '@appfactory/training';
import type {Measure,MetricKey} from '@appfactory/training';
import {Button,Field,Page,Txt,errorText,useDialog} from '../ui';
import {useLeaveGuard,useNav} from '../nav';
import {useStore} from '../store';
import {fullDate} from '../format';
import {hasConsent} from '@appfactory/training/consent';
import {ConsentPage} from '../Privacy';

const LIMIT:Partial<Record<MetricKey,number>>={weight:400,fat:80};
export function MeasureForm(){
  const {student,updateStudent}=useStore();const {back,leave}=useNav();const show=useDialog();
  const [values,setValues]=useState<Partial<Record<MetricKey,string>>>({});const [errors,setErrors]=useState<Partial<Record<MetricKey,string>>>({});const [busy,setBusy]=useState(false);
  const filled=Object.values(values).some(v=>v?.trim());
  useLeaveGuard(filled,()=>show({title:'Sair sem salvar?',text:'As medidas digitadas serão perdidas.',confirm:'Descartar medidas',cancel:'Continuar',danger:true,onConfirm:leave}));
  if(!student)return null;
  if(!hasConsent(student))return <ConsentPage onBack={back}/>;
  async function save(){
    const parsed:Measure['values']={},bad:typeof errors={};
    for(const m of METRICS){try{const n=parseNumber(values[m.key]??'',LIMIT[m.key]??300);if(n===0)throw new Error('Informe um valor maior que zero.');if(n!==null)parsed[m.key]=n;}catch(e){bad[m.key]=errorText(e);}}
    setErrors(bad);if(Object.keys(bad).length||busy)return;
    setBusy(true);
    try{const measure:Measure={id:newId(),at:Date.now(),values:parsed};await updateStudent(s=>({...s,measures:[...s.measures,measure]}));leave();}catch(e){show({title:'Não foi possível salvar',text:errorText(e)});setBusy(false);}
  }
  return <Page title="Registrar medidas" subtitle={`${student.name} · ${fullDate(Date.now())}`} onBack={back} footer={<Button title="Salvar medidas" disabled={!filled||busy} onPress={()=>void save()}/>}>
    <Txt muted>Preencha só o que você mediu. O valor anterior aparece em cada campo.</Txt>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>{METRICS.map(m=>{const last=metricHistory(student.measures,m.key).pop();return <View key={m.key} style={{width:'48%',flexGrow:m.key==='calf'?0:1}}><Field label={m.label} suffix={m.unit} keyboardType="decimal-pad" maxLength={6} placeholder={last?formatNumber(last.value):''} value={values[m.key]??''} error={errors[m.key]} onChangeText={v=>{setErrors(x=>({...x,[m.key]:undefined}));setValues(x=>({...x,[m.key]:v}));}}/></View>;})}</View>
  </Page>;
}
