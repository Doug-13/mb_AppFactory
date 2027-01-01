'use strict';
/** Medidas do corpo podem ser dados de saúde: só entram depois de uma autorização registrada no cadastro. Mude a versão quando o texto mudar de sentido. */
const VERSION=1;
const hasConsent=s=>!!s?.consent&&s.consent.v>=VERSION;
/** by: 'self' é a própria pessoa; 'coach' é o professor dizendo que o aluno autorizou. */
const authorize=(s,by,now=Date.now())=>({...s,consent:{at:now,by,v:VERSION}});
/** Retirar apaga as medidas junto. */
function withdraw(s){const {consent,...rest}=s;return {...rest,measures:[]};}
/** O código recebido sem as medidas, para quem não autorizou. */
const withoutMeasures=payload=>({...payload,measures:[]});
/** Vale a autorização mais recente ao juntar dois cadastros da mesma pessoa. */
const latest=(a,b)=>!a||(b&&b.at>a.at)?b:a;
module.exports={VERSION,hasConsent,authorize,withdraw,withoutMeasures,latest};
