'use strict';
/** Onde cada texto fica na imagem. x e y são o centro do bloco, de 0 a 1, para valer em qualquer formato. */
const MIN_SCALE=.4,MAX_SCALE=2.5;
const bound=(v,a,b)=>Math.min(Math.max(v,Math.min(a,b)),Math.max(a,b));
/** Mantém o bloco dentro da imagem. Se ele for maior que a imagem, ela fica sempre coberta por ele. box e area em pixels. */
function clampPlace(p,box,area){
  const scale=bound(p.scale,MIN_SCALE,MAX_SCALE),w=box.width*scale/area.width/2,h=box.height*scale/area.height/2;
  return {scale,x:bound(p.x,w,1-w),y:bound(p.y,h,1-h)};
}
/** Canto e tamanho do bloco na imagem, em pixels. */
function rectOf(p,box,area){const width=box.width*p.scale,height=box.height*p.scale;return {left:p.x*area.width-width/2,top:p.y*area.height-height/2,width,height};}
/** O caminho inverso: um bloco preso à esquerda e embaixo, com a margem dada. */
function cornerPlace(box,area,margin,scale=1){return {scale,x:(margin.left+box.width*scale/2)/area.width,y:(area.height-margin.bottom-box.height*scale/2)/area.height};}
/** Altura livre para um texto novo: procura, de cima para baixo, uma faixa longe dos outros. */
function freeSpot(taken,options){return options.reduce((best,y)=>{const far=Math.min(1,...taken.map(t=>Math.abs(t-y)));return far>best.far+.001?{y,far}:best;},{y:options[0],far:-1}).y;}
module.exports={MIN_SCALE,MAX_SCALE,clampPlace,rectOf,cornerPlace,freeSpot};
