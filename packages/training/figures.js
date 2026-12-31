'use strict';
/**
 * Desenhos originais dos exercícios, em uma tela de 100 x 100.
 * Cada exercício tem a posição inicial (a) e a final (b); cotovelos e joelhos são calculados.
 * Vista de lado, olhando para a direita: [quadrilX, quadrilY, inclinação do tronco, mãoX, mãoY, péX, péY].
 * Vista de frente, simétrica: [quadrilY, mãoX a partir do centro, mãoY, péX a partir do centro, péY, elevação dos ombros].
 */
const FLOOR=['l',8,95,92,95];
const BENCH=[['l',24,71,66,71],['l',31,71,31,95],['l',58,71,58,95],FLOOR];
const SEAT=[['l',31,38,31,70],['l',31,74,54,74],['l',42,74,42,95],FLOOR];
const FSEAT=[['b',39,30,22,40],['l',36,71,64,71],['l',50,71,50,95],FLOOR];
const LEGPRESS=[['l',10,60,34,85],['l',34,85,40,85],['l',44,92,90,46,2],['sled']];
const s=(m,gear,a,b,more)=>({view:'side',m,gear,a,b,...more});
const f=(m,gear,a,b,more)=>({view:'front',m,gear,a,b,...more});
const STAND=[46,57,0];
const DEFS={
  'Supino reto com barra':s(['chest','triceps'],[...BENCH,['plate','hand']],[58,63,-90,38,49,76,92],[58,63,-90,36,36,76,92]),
  'Supino reto com halteres':s(['chest','triceps'],[...BENCH,['db','hand']],[58,63,-90,38,49,76,92],[58,63,-90,36,36,76,92]),
  'Supino inclinado com halteres':s(['chest','shoulder'],[['l',57,79,31,57],['l',57,79,70,79],['l',52,79,52,95],FLOOR,['db','hand']],[56,70,-50,45,42,80,92],[56,70,-50,40,28,80,92]),
  'Supino máquina':s(['chest','triceps'],[...SEAT,['l',76,14,76,95],['lever',76,18],['grip']],[40,66,0,52,47,62,92],[40,66,0,67,45,62,92]),
  'Crucifixo com halteres':f(['chest'],[['b',40,24,20,50],['db','hand']],[63,36,38,10,95],[63,5,47,10,95],{elbow:-1,still:0}),
  'Voador (peck deck)':f(['chest'],[...FSEAT,['pad','hand']],[62,36,37,11,92],[62,5,46,11,92],{elbow:-1,still:0}),
  'Crossover na polia':f(['chest'],[['l',6,8,6,95],FLOOR,['cable',6,12]],[56.2,35,28,6,92],[56.2,5,54,6,92],{elbow:-1}),
  'Flexão de braços':s(['chest','triceps'],[FLOOR],[45,73,65,68,90,14,90],[48,82,83,68,90,14,88]),
  'Puxada frontal':f(['lats','biceps'],[['l',36,71,64,71],['l',50,71,50,95],FLOOR,['bar',30],['top']],[62,20,15,11,92],[62,22,35,11,92]),
  'Puxada com triângulo':s(['back','biceps'],[['l',32,74,56,74],['l',42,74,42,95],['l',56,59,68,59],['cable',60,4],FLOOR,['grip']],[44,66,-6,57,20,66,92],[44,66,-14,51,43,66,92]),
  'Remada baixa':s(['back','biceps'],[['l',22,79,48,79],['l',35,79,35,95],['l',70,70,70,95],['cable',92,58],FLOOR,['grip']],[34,70,16,64,56,66,82],[34,70,-6,44,59,66,82]),
  'Remada curvada':s(['back','biceps'],[FLOOR,['plate','hand']],[40,58,60,60,74,46,92],[40,58,60,52,59,46,92]),
  'Remada unilateral':s(['back','biceps'],[['l',62,76,92,76],['l',68,76,68,95],['l',87,76,87,95],FLOOR,['db','hand']],[42,58,74,62,79,36,92],[42,58,74,53,59,36,92],{hand2:[[74,74],[74,74]]}),
  'Remada máquina':s(['back','biceps'],[['l',26,74,48,74],['l',37,74,37,95],['l',48,38,48,58],['l',78,30,78,95],['lever',78,86],FLOOR,['grip']],[36,66,4,65,47,60,92],[36,66,0,51,50,60,92]),
  'Barra fixa':f(['lats','biceps'],[['l',12,14,88,14]],[62,20,14,6,96],[46,20,14,6,80]),
  'Pulldown com corda':s(['back'],[['l',90,5,90,95],['cable',84,6],FLOOR,['grip']],[40,57,18,70,22,42,92],[40,57,12,52,60,42,92]),

  'Agachamento livre':s(['quad','glute'],[FLOOR,['plate','neck']],[46,57,4,52,33,48,92],[33,74,36,51,54,48,92]),
  'Agachamento no smith':s(['quad','glute'],[['l',47,6,47,95,2],FLOOR,['plate','neck']],[46,57,2,51,33,50,92],[35,74,30,51,53,50,92]),
  'Leg press 45°':s(['quad','glute'],LEGPRESS,[34,74,-45,32,80,51,59],[34,74,-45,32,80,59,49]),
  'Cadeira extensora':s(['quad'],[['l',29,36,33,70],['l',32,71,56,71],['l',44,71,44,95],FLOOR,['pad','foot']],[40,62,-6,43,66,59,80],[40,62,-6,43,66,75,60]),
  'Mesa flexora':s(['ham'],[['l',32,69,80,69],['l',42,69,42,95],['l',72,69,72,95],FLOOR,['pad','foot']],[47,61,90,77,78,12,61],[47,61,90,77,78,29,43]),
  'Cadeira flexora':s(['ham'],[['l',29,36,33,70],['l',32,71,56,71],['l',44,71,44,95],FLOOR,['pad','foot']],[40,62,-6,43,66,75,62],[40,62,-6,43,66,54,79]),
  'Levantamento terra':s(['ham','glute','back'],[FLOOR,['plate','hand']],[33,70,50,53,83,46,92],[46,57,0,51,60,46,92],{still:0}),
  'Stiff':s(['ham','glute'],[FLOOR,['plate','hand']],[37,58,76,57,78,44,92],[45,57,0,50,60,44,92],{still:0}),
  'Passada (avanço)':s(['quad','glute'],[FLOOR,['db','hand']],[45,62,0,46,66,62,92],[46,73,0,47,77,62,92],{foot2:[[26,90],[26,90]]}),
  'Agachamento búlgaro':s(['quad','glute'],[['l',8,76,28,76],['l',18,76,18,95],FLOOR,['db','hand']],[46,60,5,49,64,56,92],[44,72,14,50,75,56,92],{foot2:[[22,72],[22,72]]}),
  'Cadeira adutora':f(['adductor'],[...FSEAT,['pad','knee']],[62,14,64,30,86],[62,14,64,8,92]),
  'Cadeira abdutora':f(['abductor'],[...FSEAT,['pad','knee']],[62,14,64,8,92],[62,14,64,30,86]),
  'Elevação pélvica':s(['glute','ham'],[['l',10,76,32,76],['l',16,76,16,95],['l',27,76,27,95],FLOOR,['plate','hip']],[48,84,-62,46,76,72,92],[51,68,-86,48,60,72,92]),
  'Glúteo na polia':s(['glute'],[['l',90,8,90,95],['l',78,48,90,48],['cableFoot2',88,91],FLOOR],[44,58,20,77,48,46,92],[44,58,32,77,48,46,92],{foot2:[[50,90],[14,78]]}),

  'Panturrilha em pé':s(['calf'],[['l',49,95,62,95,5],FLOOR,['plate','neck']],[46,57,0,51,33,47,92],[47,50,0,52,26,49,85],{toe:[55,91]}),
  'Panturrilha sentado':s(['calf'],[['l',24,72,46,72],['l',35,72,35,95],['l',54,91,66,91,5],FLOOR,['pad','knee']],[34,64,0,46,60,53,84],[34,64,4,46,58,52,78],{toe:[60,87]}),
  'Panturrilha no leg press':s(['calf'],LEGPRESS,[34,74,-45,32,80,56,52],[34,74,-45,32,80,59,49]),

  'Desenvolvimento com halteres':f(['shoulder','triceps'],[...FSEAT,['db','hand']],[62,21,33,11,92],[62,11,13,11,92]),
  'Desenvolvimento máquina':f(['shoulder','triceps'],[...FSEAT,['l',12,20,12,95],['lever',12,48],['grip']],[62,21,33,11,92],[62,14,13,11,92]),
  'Elevação lateral':f(['shoulder'],[FLOOR,['db','hand']],[56.2,13,59,6,92],[56.2,36,33,6,92],{elbow:-1}),
  'Elevação frontal':s(['shoulder'],[FLOOR,['db','hand']],[...STAND,51,60,46,92],[...STAND,73,32,46,92]),
  'Crucifixo inverso':f(['shoulder','back'],[...FSEAT,['pad','hand']],[62,5,46,11,92],[62,36,37,11,92],{elbow:-1}),
  'Encolhimento':f(['traps'],[FLOOR,['db','hand']],[56.2,13,60,6,92,0],[56.2,13,54,6,92,6],{elbow:-1}),
  'Remada alta':f(['shoulder','traps'],[FLOOR,['bar',18]],[56.2,6,59,6,92],[56.2,6,40,6,92],{elbow:-1}),

  'Rosca direta':s(['biceps'],[FLOOR,['plate','hand']],[...STAND,49,61,46,92],[...STAND,55,37,46,92]),
  'Rosca alternada':s(['biceps'],[FLOOR,['db','hand']],[...STAND,49,61,46,92],[...STAND,56,38,46,92],{hand2:[[56,38],[49,61]]}),
  'Rosca martelo':s(['biceps'],[FLOOR,['hammer']],[...STAND,49,61,46,92],[...STAND,57,40,46,92]),
  'Rosca scott':s(['biceps'],[['l',26,74,48,74],['l',37,74,37,95],['l',50,52,66,68],['l',58,60,58,95],FLOOR,['plate','hand']],[38,66,12,63,60,58,92],[38,66,12,57,40,58,92]),
  'Rosca concentrada':s(['biceps'],[['l',24,76,48,76],['l',36,76,36,95],FLOOR,['db','hand']],[36,68,36,55,75,60,92],[36,68,36,62,53,60,92]),
  'Rosca na polia':s(['biceps'],[['l',88,8,88,95],['cable',84,90],FLOOR,['grip']],[...STAND,53,60,46,92],[...STAND,56,38,46,92]),
  'Tríceps na polia':s(['triceps'],[['l',88,5,88,95],['l',62,6,88,6],['cable',62,7],FLOOR,['grip']],[46,57,5,59,41,46,92],[46,57,5,53,61,46,92]),
  'Tríceps corda':s(['triceps'],[['l',88,5,88,95],['l',64,6,88,6],['cable',64,7],FLOOR,['rope']],[44,57,14,62,41,46,92],[44,57,14,58,60,46,92]),
  'Tríceps testa':s(['triceps'],[...BENCH,['plate','hand']],[58,63,-90,23,43,76,92],[58,63,-90,35,35,76,92]),
  'Tríceps francês':s(['triceps'],[...SEAT,['db','hand']],[42,66,0,31,34,62,92],[42,66,0,45,16,62,92]),
  'Tríceps banco':s(['triceps'],[['l',14,64,38,64],['l',20,64,20,95],['l',33,64,33,95],FLOOR],[46,63,0,36,62,69,90],[46,77,0,36,62,69,90]),
  'Mergulho nas paralelas':s(['triceps','chest'],[['l',30,56,72,56],['l',68,56,68,95],FLOOR],[48,51,4,50,54,38,79],[43,67,16,50,54,33,90]),

  'Abdominal supra':s(['abs'],[FLOOR],[52,87,-88,24,80,74,91],[52,87,-52,32,62,74,91]),
  'Abdominal infra':s(['abs'],[FLOOR],[44,88,-90,48.5,88,78,84],[44,88,-90,48.5,88,53,54]),
  'Abdominal máquina':s(['abs'],[['l',28,36,28,70],['l',28,74,52,74],['l',40,74,40,95],FLOOR,['pad','hand']],[38,66,-4,47,46,60,92],[38,66,34,61,58,60,92]),
  'Abdominal oblíquo':s(['abs'],[FLOOR],[52,87,-88,24,80,74,91],[52,87,-48,56,66,62,58],{foot2:[[74,91],[74,91]]}),
  'Prancha':s(['abs'],[FLOOR],[46,77,77,81,91,12,90],[46,75,78,81,91,12,90]),
  'Prancha lateral':s(['abs'],[FLOOR],[45,78,68,79,91,12,91],[46,74,66,79,91,12,91],{hand2:[[67,38],[68,36]]}),

  'Esteira':s(['quad','calf'],[['l',12,95,80,95,5],['l',80,93,86,46],['l',74,46,87,46]],[46,56,8,60,48,62,86],[46,56,8,40,54,30,80],{foot2:[[30,80],[62,86]],hand2:[[40,54],[60,48]]}),
  'Bicicleta ergométrica':s(['quad','calf'],[['l',30,58,44,58],['l',37,58,50,80],['l',50,80,72,80],['l',72,80,68,46],['o',74,82,12],['l',28,95,88,95]],[38,51,28,68,50,56,76],[38,51,28,68,50,46,82],{foot2:[[46,82],[56,76]]}),
  'Elíptico':s(['quad','glute'],[['l',14,95,88,95],['l',80,40,80,95],['pedals'],['lever',80,86]],[46,54,6,68,42,60,86],[46,54,6,58,44,34,84],{foot2:[[34,84],[60,86]]}),
  'Escada':s(['quad','glute'],[['l',26,95,44,95],['l',44,95,44,86],['l',44,86,60,86],['l',60,86,60,77],['l',60,77,76,77],['l',76,77,76,95],['l',84,44,84,95],['l',72,46,84,46]],[42,59,12,70,46,54,82],[42,56,12,70,46,66,73],{foot2:[[36,92],[52,82]]}),
  'Remo ergométrico':s(['back','quad'],[['l',12,88,84,88],['l',76,72,82,88],['l',22,88,22,95],['l',82,88,82,95],['cable',90,64],['grip']],[52,79,22,82,62,72,82],[37,79,-16,42,62,72,82]),
  'Pular corda':f(['calf','quad'],[FLOOR,['jump']],[56.2,22,52,5,92],[50.2,22,46,5,86],{elbow:-1}),
};

const MUSCLES={Peito:['chest'],Costas:['lats'],Pernas:['quad'],Panturrilha:['calf'],Ombros:['shoulder'],'Bíceps':['biceps'],'Tríceps':['triceps'],'Abdômen':['abs'],Cardio:['quad','calf']};
const BODY=f([],[],[56.2,15,58,6,92],[56.2,15,58,6,92],{elbow:-1});

const mix=(a,b,t)=>a+(b-a)*t;
const mixAll=(a,b,t)=>a.map((v,i)=>mix(v,b[i]??v,t));
/** Encontra a junta entre dois pontos. Se o alvo estiver longe demais, o membro só estica. */
function joint([x,y],[tx,ty],length,side) {
  let dx=tx-x,dy=ty-y,d=Math.hypot(dx,dy)||.01;
  const reach=Math.min(d,length*2-.05); dx/=d; dy/=d;
  const h=Math.sqrt(length*length-reach*reach/4);
  return {mid:[x+dx*reach/2-dy*h*side,y+dy*reach/2+dx*h*side],end:[x+dx*reach,y+dy*reach]};
}
const line=(pts,w,c)=>({kind:'line',pts,w,c});
const dot=(p,r,c)=>({kind:'dot',x:p[0],y:p[1],r,c});
/** Faixa de músculo ao longo de um segmento, deslocada para a frente ou para trás. */
function band(a,b,from,to,shift,w) {
  const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1,ox=-dy/d*shift,oy=dx/d*shift;
  return line([[a[0]+dx*from+ox,a[1]+dy*from+oy],[a[0]+dx*to+ox,a[1]+dy*to+oy]],w,'muscle');
}
const ARM=14,LEG=18;

function gearShapes(gear,at,front) {
  const back=[],over=[];
  const both=p=>front?[p,[100-p[0],p[1]]]:[p];
  for (const g of gear) {
    const [k,...n]=g;
    if (k==='l') back.push(line([[n[0],n[1]],[n[2],n[3]]],n[4]??3.5,'gear'), ...(front&&n[0]===n[2]&&n[0]<30?[line([[100-n[0],n[1]],[100-n[2],n[3]]],n[4]??3.5,'gear')]:[]));
    else if (k==='b') back.push({kind:'box',x:n[0],y:n[1],w:n[2],h:n[3],c:'gear'});
    else if (k==='o') back.push({kind:'ring',x:n[0],y:n[1],r:n[2],c:'gear'});
    else if (k==='cable'||k==='lever') { const w=k==='cable'?1.4:3; back.push(line([n,front?[100-at.hand[0],at.hand[1]]:at.hand],w,'gear')); if (front) back.push(line([[100-n[0],n[1]],at.hand],w,'gear')); }
    else if (k==='cableFoot2') back.push(line([n,at.foot2],1.4,'gear'));
    else if (k==='bar') { const y=at.hand[1]; over.push(line([[50-n[0],y],[50+n[0],y]],3,'metal')); }
    else if (k==='top') back.push(line([[50,3],[50,at.hand[1]]],1.4,'gear'));
    else if (k==='grip') both(at.hand).forEach(p=>over.push(line([[p[0],p[1]-3.5],[p[0],p[1]+3.5]],3,'metal')));
    else if (k==='rope') over.push(line([at.hand,[at.hand[0]+1,at.hand[1]+6]],2.5,'metal'));
    else if (k==='plate') { const p=n[0]==='neck'?[at.shoulder[0]-3,at.shoulder[1]-3]:n[0]==='hip'?[at.hip[0],at.hip[1]-8]:at.hand; (n[0]==='hand'?over:back).push({kind:'plate',x:p[0],y:p[1],r:8.5,c:'metal'}); }
    else if (k==='db') both(at.hand).forEach(p=>over.push(line([[p[0]-5,p[1]],[p[0]+5,p[1]]],2.5,'metal'),line([[p[0]-5,p[1]-2.5],[p[0]-5,p[1]+2.5]],4,'metal'),line([[p[0]+5,p[1]-2.5],[p[0]+5,p[1]+2.5]],4,'metal')));
    else if (k==='hammer') { const p=at.hand; over.push(line([[p[0]-1,p[1]-6],[p[0]+1,p[1]+6]],2.5,'metal'),line([[p[0]-4,p[1]-6],[p[0]+2,p[1]-6]],4,'metal'),line([[p[0]-2,p[1]+6],[p[0]+4,p[1]+6]],4,'metal')); }
    else if (k==='pad') both(at[n[0]]).forEach(p=>over.push(dot([p[0]+(front&&n[0]==='knee'?(p[0]>50?4:-4):0),p[1]+(n[0]==='knee'&&!front?-6:0)],4,'metal')));
    else if (k==='sled') over.push(line([[at.foot[0]-6,at.foot[1]-10],[at.foot[0]+10,at.foot[1]+6]],4,'metal'));
    else if (k==='pedals') [at.foot,at.foot2].forEach(p=>back.push(line([[p[0]-6,p[1]+5],[p[0]+9,p[1]+5]],3,'gear'),line([[p[0]+9,p[1]+5],[80,88]],2,'gear')));
    else if (k==='jump') { const [x,y]=at.hand,low=at.lift>.5; back.push({kind:'arc',from:[100-x,y],via:[50,low?142:-48],to:[x,y],w:1.6,c:'metal'}); }
  }
  return {back,over};
}

function side(d,t) {
  const [px,py,angle,hx,hy,fx,fy]=mixAll(d.a,d.b,t),r=angle*Math.PI/180,dir=[Math.sin(r),-Math.cos(r)];
  const hip=[px,py],along=n=>[px+dir[0]*n,py+dir[1]*n],shoulder=along(23),head=along(35);
  const arm=joint(shoulder,[hx,hy],ARM,1),leg=joint(hip,[fx,fy],LEG,-1);
  const toe=(l,fixed)=>{ const dx=l.end[0]-l.mid[0],dy=l.end[1]-l.mid[1]; return fixed??(l.end[1]>88?[l.end[0]+7,l.end[1]]:[l.end[0]+dy/LEG*7,l.end[1]-dx/LEG*7]); };
  const arm2=d.hand2&&joint(shoulder,mixAll(d.hand2[0],d.hand2[1],t),ARM,1),leg2=d.foot2&&joint(hip,mixAll(d.foot2[0],d.foot2[1],t),LEG,-1);
  const {back,over}=gearShapes(d.gear,{hand:arm.end,foot:leg.end,knee:leg.mid,hip,shoulder,foot2:leg2&&leg2.end,lift:t},false);
  const out=[...back];
  if (arm2) out.push(line([shoulder,arm2.mid,arm2.end],6,'far'));
  if (leg2) out.push(line([hip,leg2.mid,leg2.end,toe(leg2)],7,'far'));
  out.push(line([along(1),along(22)],12,'body'),dot(head,6.5,'body'),line([hip,leg.mid,leg.end],8,'body'),line([leg.end,toe(leg,d.toe)],5,'body'));
  const m=new Set(d.m),torso=[hip,along(24)];
  if (m.has('chest')) out.push(band(...torso,.62,.86,3,5));
  if (m.has('back')||m.has('lats')) out.push(band(...torso,.45,.88,-3,5));
  if (m.has('abs')) out.push(band(...torso,.12,.55,3,5));
  if (m.has('glute')) out.push(dot([px+dir[1]*3.2,py-dir[0]*3.2],5,'muscle'));
  if (m.has('quad')) out.push(band(hip,leg.mid,.2,.85,-2,4));
  if (m.has('ham')) out.push(band(hip,leg.mid,.2,.85,2,4));
  if (m.has('calf')) out.push(band(leg.mid,leg.end,.15,.6,2,4));
  out.push(line([shoulder,arm.mid,arm.end],8.5,'gap'),line([shoulder,arm.mid,arm.end],6,'body'));
  if (m.has('shoulder')) out.push(dot(shoulder,4.5,'muscle'));
  if (m.has('biceps')) out.push(band(shoulder,arm.mid,.2,.85,-1,4));
  if (m.has('triceps')) out.push(band(shoulder,arm.mid,.2,.85,1,4));
  return [...out,...over];
}
function front(d,t) {
  const [py,hx,hy,fx,fy,lift=0]=mixAll(d.a,d.b,t),sy=py-24-lift;
  const arm=joint([59,sy+1],[50+hx,hy],ARM,d.elbow??1),leg=joint([55,py],[50+fx,fy],LEG,-1);
  const {back,over}=gearShapes(d.gear,{hand:arm.end,foot:leg.end,knee:leg.mid,lift:t},true);
  const flip=p=>[100-p[0],p[1]],out=[...back],m=new Set(d.m);
  const twin=(pts,w,c)=>out.push(line(pts,w,c),line(pts.map(flip),w,c));
  twin([[55,py],leg.mid,leg.end],8,'body'); twin([leg.end,[leg.end[0]+3,leg.end[1]+1]],5,'body');
  out.push({kind:'shape',pts:[[42,sy+1],[58,sy+1],[55,py],[45,py]],w:7,c:'body'},line([[50,sy-3],[50,sy+2]],5,'body'),dot([50,sy-11],6.5,'body'));
  if (m.has('traps')) twin([[52,sy-2],[56.5,sy]],3.5,'muscle');
  if (m.has('chest')) twin([[53,sy+6],[56,sy+5.5]],6,'muscle');
  if (m.has('lats')) twin([[57.5,sy+6],[55.5,sy+15]],4,'muscle');
  if (m.has('back')) twin([[53,sy+4],[53,sy+11]],4,'muscle');
  if (m.has('abs')) out.push(line([[50,sy+12],[50,py-1]],6,'muscle'));
  if (m.has('glute')) twin([[54,py-1],[54.5,py+1]],6,'muscle');
  const thigh=(from,to,shift,w)=>{ const b=band([55,py],leg.mid,from,to,shift,w); twin(b.pts,w,'muscle'); };
  if (m.has('quad')) thigh(.3,.85,0,4);
  if (m.has('ham')) thigh(.3,.85,1.2,3);
  if (m.has('adductor')) thigh(.1,.85,2,3.5);
  if (m.has('abductor')) thigh(.05,.8,-2,3.5);
  if (m.has('calf')) { const b=band(leg.mid,leg.end,.15,.6,0,4); twin(b.pts,4,'muscle'); }
  twin([[59,sy+1],arm.mid,arm.end],8.5,'gap'); twin([[59,sy+1],arm.mid,arm.end],6,'body');
  if (m.has('shoulder')) { out.push(dot([59,sy+1],4.5,'muscle'),dot([41,sy+1],4.5,'muscle')); }
  for (const [name,shift] of [['biceps',-.8],['triceps',.8]]) if (m.has(name)) { const b=band([59,sy+1],arm.mid,.25,.85,shift,4); twin(b.pts,4,'muscle'); }
  return [...out,...over];
}
const plain=v=>String(v).trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ');
const BY_NAME=new Map(Object.entries(DEFS).map(([k,v])=>[plain(k),v]));
/** Formas do exercício no instante t (0 = início, 1 = fim); sem t, a posição que melhor o identifica. null quando não há desenho próprio. */
function figure(name,t) { const d=BY_NAME.get(plain(name)); return d?(d.view==='side'?side:front)(d,t??d.still??1):null; }
/** Corpo de frente com os grupos musculares destacados. */
function bodyMap(groups) { return front({...BODY,m:groups.flatMap(g=>MUSCLES[g]??[])},0); }
module.exports={figure,bodyMap,FIGURE_NAMES:Object.keys(DEFS)};
