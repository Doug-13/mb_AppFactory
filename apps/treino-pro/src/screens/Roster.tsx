import React,{useState} from 'react';
import {View,useWindowDimensions} from 'react-native';
import {Button,Card,Empty,Field,IconButton,Page,Plate,Txt,errorText,useDialog} from '../ui';
import {useNav} from '../nav';
import {useStore} from '../store';
import {useTheme} from '../theme';
import {plural,relativeDay} from '../format';

export function Roster(){
  const {index,openStudent}=useStore();const {push}=useNav();const show=useDialog();const t=useTheme();
  const [query,setQuery]=useState('');const wide=useWindowDimensions().width>=680;
  const plain=(s:string)=>s.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const list=index.roster.filter(r=>plain(r.name).includes(plain(query.trim()))).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
  const open=(id:string)=>openStudent(id).then(()=>push({name:'student'})).catch(e=>show({title:'Não foi possível abrir',text:errorText(e)}));
  return <Page title="Alunos" subtitle={index.ownerName} right={<><IconButton name="business-outline" label="Academia" onPress={()=>push({name:'gyms'})}/><IconButton name="bulb-outline" label="Dicas" onPress={()=>push({name:'tips'})}/><IconButton name="settings-outline" label="Ajustes" onPress={()=>push({name:'settings'})}/></>} footer={<Button title="Cadastrar aluno" icon="person-add" onPress={()=>push({name:'profile',create:true})}/>}>
    {index.roster.length===0?<Empty icon="people-outline" title="Cadastre seu primeiro aluno" text="Depois você registra as medidas, monta os treinos A e B e envia tudo para o celular dele."/>:<>
      <Field label="Buscar aluno" value={query} onChangeText={setQuery} placeholder="Nome" autoCorrect={false}/>
      <Txt v="small" muted>{plural(list.length,'aluno','alunos')}</Txt>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>
        {list.map(r=><Card key={r.id} label={'Abrir '+r.name} onPress={()=>void open(r.id)} style={{width:wide?'48.5%':'100%',flexDirection:'row',alignItems:'center',gap:14,padding:14}}>
          {r.next?<Plate letter={r.next}/>:<View style={{width:44,height:44,borderRadius:22,borderWidth:2,borderColor:t.border,borderStyle:'dashed'}}/>}
          <View style={{flex:1,gap:2}}><Txt v="strong" lines={1}>{r.name}{r.id===index.soloId?' (meu treino)':''}</Txt>
            <Txt v="small" muted lines={1}>{!r.next?'Sem treino montado':r.lastAt?'Último treino '+relativeDay(r.lastAt):plural(r.workouts,'treino','treinos')+', ainda não começou'}</Txt></View>
        </Card>)}
      </View>
      {list.length===0&&<Txt muted>Nenhum aluno com esse nome.</Txt>}
    </>}
  </Page>;
}
