import React,{useEffect,useState} from 'react';
import {Alert,View,Text} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {ThemeProvider,Screen,Heading,Body,Card,Button,Field,Loading,Tabs,useTheme} from '@appfactory/ui';
import {brl,totals,quoteHtml} from '@appfactory/core';
import type {Quote,Company,Item} from '@appfactory/core';
import {readJson,writeJson} from '@appfactory/database';
import {createAndSharePdf} from '@appfactory/documents';
type Data={quotes:Quote[];company:Company;next:number};
const initial:Data={quotes:[],company:{name:'',contact:''},next:1};
const emptyItem=():Item=>({description:'',quantity:'1',unitPrice:''});
const dateNow=()=>new Date().toLocaleDateString('pt-BR');
const message=(e:unknown)=>e instanceof Error?e.message:String(e);
function Main(){
 const t=useTheme();
 const [data,setData]=useState<Data>(initial);
 const [loaded,setLoaded]=useState(false);
 const [failure,setFailure]=useState('');
 const [tab,setTab]=useState('list');
 const [draft,setDraft]=useState<Quote|null>(null);
 const [company,setCompany]=useState<Company>(initial.company);
 const [busy,setBusy]=useState(false);
 useEffect(()=>{let alive=true;readJson('orcamento-pro:v1',initial).then(v=>{if(alive){setData(v);setCompany(v.company);setLoaded(true);}}).catch(e=>{if(alive)setFailure(message(e));});return()=>{alive=false;};},[]);
 async function persist(next:Data){await writeJson('orcamento-pro:v1',next);setData(next);}
 function newQuote(){setDraft({id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),number:String(data.next).padStart(4,'0'),client:'',date:dateNow(),validity:'15 dias',notes:'',discount:'0',items:[emptyItem()],status:'Rascunho'});setTab('edit');}
 function change(p:Partial<Quote>){setDraft(d=>d?{...d,...p}:d);}
 function updateItem(index:number,patch:Partial<Item>){setDraft(d=>d?{...d,items:d.items.map((i,n)=>n===index?{...i,...patch}:i)}:d);}
 function validate(q:Quote){if(!q.client.trim())throw new Error('Informe o nome do cliente.');return totals(q.items,q.discount);}
 async function save(){if(!draft||busy)return;setBusy(true);try{validate(draft);const existing=data.quotes.some(q=>q.id===draft.id);await persist({...data,quotes:existing?data.quotes.map(q=>q.id===draft.id?draft:q):[draft,...data.quotes],next:data.next+(existing?0:1)});setDraft(null);setTab('list');}catch(e){Alert.alert('Não foi possível salvar',message(e));}finally{setBusy(false);}}
 async function pdf(q:Quote){if(busy)return;setBusy(true);try{validate(q);await createAndSharePdf(quoteHtml(q,data.company));}catch(e){Alert.alert('PDF',message(e));}finally{setBusy(false);}}
 function remove(q:Quote){Alert.alert('Excluir orçamento?',q.number,[{text:'Cancelar',style:'cancel'},{text:'Excluir',style:'destructive',onPress:async()=>{setBusy(true);try{await persist({...data,quotes:data.quotes.filter(x=>x.id!==q.id)});}catch(e){Alert.alert('Erro',message(e));}finally{setBusy(false);}}}]);}
 function navigate(id:string){if(busy||id===tab)return;if(tab==='edit'&&draft){Alert.alert('Descartar alterações?','As alterações não salvas serão perdidas.',[{text:'Continuar editando',style:'cancel'},{text:'Descartar',style:'destructive',onPress:()=>{setDraft(null);setTab(id);}}]);return;}setTab(id);}
 if(failure)return <Screen><Heading>Armazenamento indisponível</Heading><Body>{failure}</Body><Body muted>Reabra o aplicativo. Os dados existentes não foram sobrescritos.</Body></Screen>;
 if(!loaded)return <Screen><Loading/></Screen>;
 let preview:number|null=null;try{if(draft)preview=totals(draft.items,draft.discount).total;}catch{}
 const sum=data.quotes.filter(q=>q.status==='Aprovado').reduce((s,q)=>s+totals(q.items,q.discount).total,0);
 return <Screen>
  <Body muted>ORÇAMENTO PRO</Body>
  <Heading>{tab==='settings'?'Seu negócio':tab==='edit'?'Editar orçamento':'Meus orçamentos'}</Heading>
  <Tabs items={[{id:'list',label:'Orçamentos'},{id:'settings',label:'Empresa'},...(tab==='edit'?[{id:'edit',label:'Editor'}]:[])]} value={tab} onChange={navigate}/>
  {tab==='list'&&<>
    <View style={{backgroundColor:t.surface,borderColor:t.border,borderWidth:1,borderRadius:18,padding:18,gap:5}}><Body muted>Total aprovado</Body><Text style={{color:t.primary,fontSize:30,fontWeight:'800'}}>{brl(sum)}</Text><Body muted>{data.quotes.length} orçamento(s) cadastrado(s)</Body></View>
    <Button title="+ Novo orçamento" onPress={newQuote} disabled={busy}/>
    {data.quotes.length===0&&<Card><Body strong>Seu primeiro orçamento</Body><Body muted>Cadastre o cliente e os serviços, ajuste os valores e compartilhe um PDF profissional.</Body></Card>}
    {data.quotes.map(q=><Card key={q.id}><Body strong>{q.client} · Nº {q.number}</Body><Body muted>{q.date} · {q.status}</Body><Text style={{fontSize:23,fontWeight:'800',color:t.text}}>{brl(totals(q.items,q.discount).total)}</Text><Button title="Editar" secondary disabled={busy} onPress={()=>{setDraft(q);setTab('edit');}}/><Button title="Compartilhar PDF" secondary disabled={busy} onPress={()=>void pdf(q)}/><Button title="Excluir" secondary disabled={busy} onPress={()=>remove(q)}/></Card>)}
  </>}
  {tab==='settings'&&<Card><Body muted>Os dados aparecerão nos documentos que você gerar.</Body><Field label="Nome da empresa ou profissional" value={company.name} onChangeText={name=>setCompany(v=>({...v,name}))}/><Field label="Contato / dados comerciais" multiline value={company.contact} onChangeText={contact=>setCompany(v=>({...v,contact}))}/><Button title="Salvar dados da empresa" disabled={busy} onPress={()=>{setBusy(true);persist({...data,company}).then(()=>Alert.alert('Dados salvos')).catch(e=>Alert.alert('Erro',message(e))).finally(()=>setBusy(false));}}/></Card>}
  {tab==='edit'&&draft&&<>
   <Card><Body strong>Nº {draft.number} · {draft.date}</Body><Field label="Cliente" value={draft.client} onChangeText={client=>change({client})}/><Field label="Validade" value={draft.validity} onChangeText={validity=>change({validity})}/><Body strong>Status</Body><View style={{gap:6}}>{(['Rascunho','Enviado','Aprovado','Recusado'] as const).map(status=><Button key={status} title={status===draft.status?'✓ '+status:status} secondary={draft.status!==status} disabled={busy} onPress={()=>change({status})}/>)}</View></Card>
   {draft.items.map((item,i)=><Card key={i}><Body strong>Item {i+1}</Body><Field label="Produto ou serviço" value={item.description} onChangeText={description=>updateItem(i,{description})}/><View style={{flexDirection:'row',gap:12}}><View style={{flex:1}}><Field label="Quantidade" keyboardType="decimal-pad" value={item.quantity} onChangeText={quantity=>updateItem(i,{quantity})}/></View><View style={{flex:1}}><Field label="Preço unitário (R$)" keyboardType="decimal-pad" value={item.unitPrice} onChangeText={unitPrice=>updateItem(i,{unitPrice})}/></View></View>{draft.items.length>1&&<Button title="Remover item" secondary disabled={busy} onPress={()=>change({items:draft.items.filter((_,n)=>n!==i)})}/>}</Card>)}
   <Button title="+ Adicionar item" secondary disabled={busy||draft.items.length>=200} onPress={()=>change({items:[...draft.items,emptyItem()]})}/>
   <Card><Field label="Desconto (%)" keyboardType="decimal-pad" value={draft.discount} onChangeText={discount=>change({discount})}/><Field label="Observações" multiline value={draft.notes} onChangeText={notes=>change({notes})}/><Body muted>Total do orçamento</Body><Text style={{color:t.primary,fontWeight:'800',fontSize:28}}>{preview===null?'—':brl(preview)}</Text></Card>
   <Button title={busy?'Aguarde...':'Salvar orçamento'} disabled={busy} onPress={()=>void save()}/>
   <Button title="Compartilhar PDF (prévia)" secondary disabled={busy} onPress={()=>void pdf(draft)}/>
  </>}
 </Screen>;
}
export default function App(){return <SafeAreaProvider><ThemeProvider><Main/></ThemeProvider></SafeAreaProvider>;}
