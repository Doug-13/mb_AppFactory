'use strict';
/** Regras puras da conta única: sem React Native, para poder testar com Node. */
const normalizeEmail=text=>String(text??'').trim().toLowerCase();
const isEmail=text=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(text));
const normalizeCode=text=>String(text??'').replace(/\D/g,'').slice(0,10);
const isCode=text=>/^\d{6,10}$/.test(normalizeCode(text));
const redirectUrl=scheme=>scheme+'://conta';

/** Lê a volta do navegador. Os parâmetros podem vir depois de ? ou de #. */
function readRedirect(url){
  const params={};
  for(const part of String(url).split(/[?#]/).slice(1).join('&').split('&')){
    const at=part.indexOf('=');if(at<1)continue;
    try{params[part.slice(0,at)]=decodeURIComponent(part.slice(at+1).replace(/\+/g,' '));}catch{/* parâmetro malformado */}
  }
  return {code:params.code||null,cancelled:params.error==='access_denied',error:params.error?params.error_description||params.error:null};
}

function toUser(user){
  if(!user||typeof user!=='object'||typeof user.id!=='string')return null;
  const meta=user.user_metadata||{};
  return {id:user.id,email:user.email||'',name:String(meta.full_name||meta.name||'')};
}
/** Sem internet a sessão vencida não renova, mas a pessoa continua conectada neste aparelho. */
function storedUser(raw){
  if(!raw)return null;
  try{const s=JSON.parse(raw);return s&&s.refresh_token?toUser(s.user):null;}catch{return null;}
}

const MESSAGES={
  otp_expired:'O código está errado ou venceu. Confira ou peça outro.',
  over_email_send_rate_limit:'Muitos códigos pedidos. Espere um pouco e tente de novo.',
  over_request_rate_limit:'Muitas tentativas. Espere alguns minutos e tente de novo.',
  email_address_invalid:'Este e-mail não foi aceito. Confira o endereço.',
  email_address_not_authorized:'O envio de códigos por e-mail ainda não está liberado.',
  signup_disabled:'A criação de contas está desligada no momento.',
  user_banned:'Esta conta está bloqueada.',
};
function accountErrorText(error){
  const e=error&&typeof error==='object'?error:{};
  if(MESSAGES[e.code])return MESSAGES[e.code];
  if(e.name==='AuthRetryableFetchError'||/network request failed|failed to fetch|fetch failed/i.test(String(e.message||'')))return 'Sem conexão com o serviço de contas. Confira a internet e tente de novo.';
  if(e.status===429)return MESSAGES.over_request_rate_limit;
  return 'Não foi possível concluir. Tente de novo.';
}

/**
 * O cofre do aparelho recomenda até 2048 bytes por item e a sessão passa disso, então ela é dividida.
 * As partes novas são gravadas antes do índice: se o app fechar no meio, a sessão anterior continua válida.
 */
function chunkedStore(backend,size=600){
  const head=async key=>{
    try{const h=JSON.parse(await backend.getItem(key)||'null');return h&&Number.isInteger(h.count)&&typeof h.gen==='string'?h:null;}catch{return null;}
  };
  const part=(key,gen,i)=>key+'.'+gen+'.'+i;
  const drop=async(key,h)=>{if(h)for(let i=0;i<h.count;i++)await backend.removeItem(part(key,h.gen,i));};
  const split=value=>{
    const parts=[];
    for(let i=0;i<value.length;){
      let end=Math.min(value.length,i+size);
      const last=value.charCodeAt(end-1);
      if(end<value.length&&last>=0xd800&&last<=0xdbff&&end-i>1)end--;
      parts.push(value.slice(i,end));i=end;
    }
    return parts;
  };
  let queue=Promise.resolve();
  const inOrder=job=>{const run=queue.then(job,job);queue=run.catch(()=>{});return run;};
  return {
    getItem:key=>inOrder(async()=>{
      const h=await head(key);if(!h)return null;
      let out='';
      for(let i=0;i<h.count;i++){
        let p=null;try{p=await backend.getItem(part(key,h.gen,i));}catch{/* cofre ilegível: pede login de novo */}
        if(p===null)return null;
        out+=p;
      }
      return out;
    }),
    setItem:(key,value)=>inOrder(async()=>{
      const old=await head(key),gen=old&&old.gen==='a'?'b':'a',parts=split(value);
      for(let i=0;i<parts.length;i++)await backend.setItem(part(key,gen,i),parts[i]);
      await backend.setItem(key,JSON.stringify({gen,count:parts.length}));
      await drop(key,old);
    }),
    removeItem:key=>inOrder(async()=>{const old=await head(key);await backend.removeItem(key);await drop(key,old);}),
  };
}
module.exports={normalizeEmail,isEmail,normalizeCode,isCode,redirectUrl,readRedirect,toUser,storedUser,accountErrorText,chunkedStore};
