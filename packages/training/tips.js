'use strict';
/**
 * Conteúdo informativo, com fonte em cada item. Os números foram conferidos em dezembro de 2026.
 * Ao editar: resuma só o que a fonte diz e não prescreva dieta, carga ou tratamento.
 */
const SOURCES={
  acsm:{name:'Colégio Americano de Medicina do Esporte, 2026',url:'https://acsm.org/resistance-training-guidelines-update-2026/'},
  heart:{name:'Associação Americana do Coração',url:'https://www.heart.org/en/healthy-living/fitness/fitness-basics/warm-up-cool-down'},
  infarto:{name:'Ministério da Saúde, campanha do infarto',url:'https://www.gov.br/saude/pt-br/campanhas-da-saude/2022/infarto-agudo-do-miocardio/campanha-nacional-do-infarto-do-miocardio/folheto.pdf'},
  guia:{name:'Guia Alimentar para a População Brasileira',url:'https://lcsoabcpaulista.fsp.usp.br/wp-content/uploads/2021/08/guiadebolso2018.pdf'},
  issn:{name:'Sociedade Internacional de Nutrição Esportiva, 2017',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC5477153/'},
  sleep:{name:'Academia Americana de Medicina do Sono, 2015',url:'https://aasm.org/aasm-and-srs-publish-new-sleep-duration-consensus-statement/'},
  habits:{name:'Sleep Education, Academia Americana de Medicina do Sono',url:'https://sleepeducation.org/healthy-sleep/healthy-sleep-habits/'},
  who:{name:'Organização Mundial da Saúde, 2024',url:'https://www.who.int/news/item/26-06-2024-nearly-1.8-billion-adults-at-risk-of-disease-from-not-doing-enough-physical-activity'},
  whoFacts:{name:'Organização Mundial da Saúde, 2026',url:'https://www.who.int/news-room/fact-sheets/detail/physical-activity'},
  brasil:{name:'Ministério da Saúde, 2026',url:'https://www.gov.br/saude/pt-br/centrais-de-conteudo/apresentacoes/2026/viva-mais-brasil-mais-saude-na-vida-dos-brasileiros.pdf'},
  bjsm:{name:'British Journal of Sports Medicine, 2022',url:'https://www.bmj.com/company/newsroom/30-60-mins-of-weekly-muscle-strengthening-activity-linked-to-10-20-lower-death-risk/'},
};
const TOPICS=[{id:'treino',label:'Treino'},{id:'alimentacao',label:'Alimentação'},{id:'descanso',label:'Descanso'},{id:'numeros',label:'Números'}];
const TIPS=[
  {id:'comecar',topic:'treino',title:'O maior ganho é começar',text:'A maior diferença aparece quando a pessoa sai de nenhum treino de força para algum. O melhor treino é aquele que você consegue manter.',source:'acsm'},
  {id:'duas-vezes',topic:'treino',title:'Cada músculo, duas vezes por semana',text:'Para adultos saudáveis, a orientação é treinar os principais grupos musculares pelo menos duas vezes por semana.',source:'acsm'},
  {id:'massa',topic:'treino',title:'Para ganhar massa, conte as séries',text:'A referência é cerca de 10 séries por grupo muscular na semana, somando todos os treinos.',source:'acsm'},
  {id:'forca',topic:'treino',title:'Para ganhar força, use mais carga',text:'Cargas perto de 80% do seu máximo, em 2 ou 3 séries por exercício, são a referência. Aumente aos poucos e com um professor por perto.',source:'acsm'},
  {id:'falha',topic:'treino',title:'Não precisa ir até a falha',text:'Treinar até não conseguir mais repetir não trouxe vantagem constante para o adulto saudável comum.',source:'acsm'},
  {id:'casa',topic:'treino',title:'Treino em casa também vale',text:'Elásticos e exercícios com o peso do corpo melhoram força, massa muscular e função física.',source:'acsm'},
  {id:'aquecer',topic:'treino',title:'Aqueça de 5 a 10 minutos',text:'Comece com a mesma atividade em ritmo mais lento. Se o treino for intenso, aqueça por mais tempo.',source:'heart'},
  {id:'alongar',topic:'treino',title:'Alongue com o corpo quente',text:'Depois do treino, segure cada posição de 10 a 30 segundos, sem balançar e sem sentir dor.',source:'heart'},
  {id:'parar',topic:'treino',title:'Dor no peito é sinal para parar',text:'Dor no peito, suor frio, palidez e sensação de desmaio são sinais de alerta de infarto. Pare o treino e ligue para o SAMU, 192.',source:'infarto'},
  {id:'base',topic:'alimentacao',title:'Comida de verdade como base',text:'Prefira alimentos in natura ou pouco processados e pratos feitos em casa, como arroz, feijão, ovos, carnes, legumes e frutas.',source:'guia'},
  {id:'ultra',topic:'alimentacao',title:'Evite ultraprocessados',text:'Refrigerante, biscoito recheado, salgadinho e macarrão instantâneo ficam melhor fora da rotina.',source:'guia'},
  {id:'sede',topic:'alimentacao',title:'Beba água ao primeiro sinal de sede',text:'A quantidade varia com idade, peso e atividade física. Refrigerantes e bebidas adoçadas não são boas fontes de hidratação.',source:'guia'},
  {id:'proteina',topic:'alimentacao',title:'Distribua a proteína no dia',text:'Quem treina consegue atingir a proteína do dia com comida. Dividir entre as refeições é melhor do que concentrar em uma só. A quantidade certa para você é assunto para nutricionista.',source:'issn'},
  {id:'atencao',topic:'alimentacao',title:'Coma com calma',text:'Procure comer em horários parecidos, com atenção, em um lugar tranquilo e, quando der, com companhia.',source:'guia'},
  {id:'planejar',topic:'alimentacao',title:'Planeje as refeições',text:'Reserve tempo para comprar e cozinhar. Ao comer fora, prefira lugares que preparam a comida na hora.',source:'guia'},
  {id:'propaganda',topic:'alimentacao',title:'Desconfie de propaganda',text:'Tenha olhar crítico com o que a publicidade diz sobre comida.',source:'guia'},
  {id:'sono',topic:'descanso',title:'Durma 7 horas ou mais',text:'É a recomendação para adultos de 18 a 60 anos, com regularidade.',source:'sleep'},
  {id:'horario',topic:'descanso',title:'Mantenha o horário de sono',text:'Tente deitar e acordar na mesma hora todos os dias, inclusive no fim de semana.',source:'habits'},
  {id:'telas',topic:'descanso',title:'Desligue as telas antes de deitar',text:'Largue o celular e outros aparelhos pelo menos 30 minutos antes de dormir.',source:'habits'},
  {id:'desacelerar',topic:'descanso',title:'Termine o treino devagar',text:'Diminua o ritmo por 5 a 10 minutos para o coração desacelerar aos poucos.',source:'heart'},
];
const STATS=[
  {id:'brasil-ativo',value:'42,3%',text:'dos adultos nas capitais brasileiras fizeram ao menos 150 minutos por semana de atividade física no tempo livre em 2024.',bars:[{label:'2009',value:30.3},{label:'2024',value:42.3}],source:'brasil'},
  {id:'mundo-inativo',value:'31%',text:'dos adultos no mundo não atingiam o nível recomendado de atividade física em 2022. São cerca de 1,8 bilhão de pessoas.',bars:[{label:'2022',value:31}],source:'who'},
  {id:'recomendado',value:'150 min',text:'de atividade moderada por semana, ou 75 minutos de atividade intensa, é a recomendação para adultos.',source:'who'},
  {id:'forca-saude',value:'10% a 17%',text:'menos risco de morte entre quem faz exercícios de força. O melhor resultado apareceu entre 30 e 60 minutos por semana. São estudos de observação, que mostram relação, não causa.',source:'bjsm'},
  {id:'parado',value:'20% a 30%',text:'mais risco de morte entre pessoas pouco ativas, em comparação com as ativas.',source:'whoFacts'},
  {id:'frutas',value:'31,4%',text:'dos adultos nas capitais comiam frutas e hortaliças em cinco dias ou mais por semana em 2024.',bars:[{label:'2008',value:33},{label:'2024',value:31.4}],source:'brasil'},
  {id:'sono-curto',value:'20,2%',text:'dos adultos nas capitais disseram dormir menos de 6 horas por noite.',bars:[{label:'Capitais',value:20.2}],source:'brasil'},
];
/** A mesma dica o dia inteiro, no horário do aparelho; muda à meia-noite. */
function tipOfDay(now=Date.now()) { const d=new Date(now); const day=Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000); return TIPS[(day*7)%TIPS.length]; }
module.exports={SOURCES,TOPICS,TIPS,STATS,tipOfDay};
