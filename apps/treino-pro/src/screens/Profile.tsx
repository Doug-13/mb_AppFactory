import React,{useState} from 'react';
import {emptyStudent,parseNumber} from '@appfactory/training';
import {Button,Field,IconButton,Page,Txt,errorText,useDialog} from '../ui';
import {useLeaveGuard,useNav} from '../nav';
import {useStore} from '../store';

export function Profile({create}:{create:boolean}){
  const {index,student,addStudent,openStudent,updateStudent,deleteStudent}=useStore();const {back,leave,replace,push,reset}=useNav();const show=useDialog();
  const base=create?null:student;const coach=index.mode==='coach',mine=base?.id===index.soloId&&!!base;
  const first={name:base?.name??'',goal:base?.goal??'',height:base?.height?String(base.height).replace('.',','):'',notes:base?.notes??''};
  const [f,setF]=useState(first);const [error,setError]=useState('');const [busy,setBusy]=useState(false);
  const dirty=JSON.stringify(f)!==JSON.stringify(first);
  useLeaveGuard(dirty&&!busy,()=>show({title:'Sair sem salvar?',text:'As mudanças neste cadastro serão perdidas.',confirm:'Descartar mudanças',cancel:'Continuar editando',danger:true,onConfirm:leave}));
  async function save(){
    let height:number|null;
    try{height=parseNumber(f.height,250);if(height!==null&&height<50)throw new Error('Informe a altura em centímetros, como 172.');}catch(e){setError(errorText(e));return;}
    setBusy(true);const data={name:f.name.trim(),goal:f.goal.trim(),height,notes:f.notes.trim()};
    try{
      if(!create){await updateStudent(s=>({...s,...data}));leave();return;}
      const s={...emptyStudent(data.name),...data};await addStudent(s);await openStudent(s.id);replace({name:'student'});push({name:'measure'});
    }catch(e){show({title:'Não foi possível salvar',text:errorText(e)});setBusy(false);}
  }
  const remove=()=>base&&show({title:`Excluir ${base.name}?`,text:'Medidas, treinos e histórico deste aluno serão apagados deste aparelho. Não dá para desfazer.',confirm:'Excluir aluno',danger:true,onConfirm:()=>{deleteStudent(base.id).then(reset).catch(e=>show({title:'Não foi possível excluir',text:errorText(e)}));}});
  return <Page title={create?'Novo aluno':coach?'Cadastro do aluno':'Meu cadastro'} onBack={back} right={base&&coach?<IconButton name="trash-outline" label="Excluir aluno" onPress={remove}/>:undefined} footer={<Button title={create?'Salvar e registrar medidas':'Salvar cadastro'} disabled={!f.name.trim()||busy||(!create&&!dirty)} onPress={()=>void save()}/>}>
    <Field label="Nome" value={f.name} maxLength={80} autoCapitalize="words" autoFocus={create} onChangeText={name=>setF({...f,name})}/>
    <Field label="Objetivo" value={f.goal} maxLength={200} placeholder="Ex.: ganhar força" onChangeText={goal=>setF({...f,goal})}/>
    <Field label="Altura" suffix="cm" value={f.height} maxLength={5} keyboardType="decimal-pad" placeholder="Ex.: 172" error={error||undefined} onChangeText={height=>{setError('');setF({...f,height});}}/>
    <Field label={coach&&!mine?'Observações do professor':'Observações'} value={f.notes} maxLength={1000} multiline placeholder="Ex.: lesão, restrição, horário" onChangeText={notes=>setF({...f,notes})}/>
    <Txt v="small" muted>As observações não vão no código de envio.{coach&&!mine?' Anote lesões e restrições só com autorização do aluno.':''}</Txt>
  </Page>;
}
