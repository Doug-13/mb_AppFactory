const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../packages/training');
const DAY=86400000;
const now=new Date(2026,11,30,18).getTime(); // quarta-feira
function student(){const s=T.emptyStudent('Ana Souza',now);s.workouts=T.templateAB();return s;}
function train(s,index,at,load='20'){const a=T.startSession(s,index,at-3600000);a.entries.forEach(e=>e.sets.forEach(x=>{x.load=load;x.done=true;}));s.sessions.push(T.finishSession(a,at));return s;}
test('alterna A, B, A',()=>{const s=student();assert.equal(T.nextWorkoutIndex(s),0);train(s,0,now-3*DAY);assert.equal(T.nextWorkoutIndex(s),1);train(s,1,now-2*DAY);assert.equal(T.nextWorkoutIndex(s),0);});
test('repetir A mantém B como próximo',()=>{const s=student();train(s,0,now-3*DAY);train(s,0,now-DAY);assert.equal(T.nextWorkoutIndex(s),1);});
test('pula treino sem exercícios e aceita plano vazio',()=>{const s=student();s.workouts[1].exercises=[];train(s,0,now);assert.equal(T.nextWorkoutIndex(s),0);assert.equal(T.nextWorkoutIndex(T.emptyStudent('B')),-1);});
test('treino removido usa a letra para seguir a sequência',()=>{const s=student();train(s,0,now);s.workouts=T.templateAB();assert.equal(T.nextWorkoutIndex(s),1);});
test('repete a última carga por série',()=>{const s=student();train(s,0,now-DAY,'22,5');assert.equal(T.startSession(s,0).entries[0].sets[2].load,'22,5');});
test('carga alta volta ao campo e pode ser concluída',()=>{const s=student();train(s,0,now-DAY,'1200');const a=T.startSession(s,0);assert.equal(a.entries[0].sets[0].load,'1200');a.entries[0].sets[0].done=true;assert.equal(T.finishSession(a).entries[0].sets[0].load,1200);});
test('grava só séries marcadas',()=>{const s=student();const a=T.startSession(s,0,now);assert.throws(()=>T.finishSession(a));a.entries[0].sets[0].done=true;const done=T.finishSession(a,now+60000);assert.equal(T.countSets(done),1);assert.equal(done.entries.length,1);});
test('recorde só com carga anterior',()=>{const s=student();train(s,0,now-DAY,'20');assert.equal(T.newRecords(s.sessions[0],s.sessions).length,0);train(s,0,now,'25');assert.deepEqual(T.newRecords(s.sessions[1],s.sessions)[0],{name:'Supino máquina',load:25,previous:20});});
test('volume ignora exercícios por tempo',()=>{const s=train(student(),0,now,'10');assert.equal(T.volume(s.sessions[0]),5*3*10*10);});
test('semana começa na segunda',()=>{const s=train(student(),0,now);const d=T.weekDays(s.sessions,now);assert.equal(new Date(d[0].at).getDay(),1);assert.deepEqual(d[2].letters,['A']);const w=T.weeklyCounts(s.sessions,8,now);assert.equal(w.length,8);assert.equal(w[7].count,1);});
test('números com vírgula e limites',()=>{assert.equal(T.parseNumber('72,5'),72.5);assert.equal(T.parseNumber(' '),null);for(const v of ['-1','1e3','abc','1,234','1.000,5'])assert.throws(()=>T.parseNumber(v),v);assert.throws(()=>T.parseNumber('500',400));assert.equal(T.formatNumber(12345.5),'12.345,5');});
test('código do treino: ida e volta dentro de uma mensagem',()=>{const s=student();s.goal='Força 💪 e saúde';s.notes='Dor no joelho';s.measures=[{id:'m1',at:now,values:{weight:72.5,waist:80}}];const code=T.encodePlan(s);const p=T.decodeCode('Oi, Ana!\n\n'+code+'\n\nBom treino');assert.equal(p.kind,'plan');assert.deepEqual(p.workouts,s.workouts);assert.deepEqual(p.measures,s.measures);assert.equal(p.goal,s.goal);assert.ok(!JSON.stringify(p).includes('joelho'));});
test('aluno recebe, treina e devolve a evolução',()=>{const coach=student();let me=T.applyPlan(T.emptyStudent('Ana'),T.decodeCode(T.encodePlan(coach)));train(me,0,now-DAY);me=T.applyPlan(me,T.decodeCode(T.encodePlan(coach)));assert.equal(me.sessions.length,1);assert.equal(T.nextWorkoutIndex(me),1);const progress=T.decodeCode(T.encodeProgress(me));const r=T.applyProgress(coach,progress);assert.equal(r.added,1);assert.equal(T.nextWorkoutIndex(r.student),1);assert.equal(T.applyProgress(r.student,progress).added,0);assert.throws(()=>T.applyProgress(student(),progress),/não corresponde/);});
test('código alterado, cortado ou ausente é recusado',()=>{const code=T.encodePlan(student());assert.throws(()=>T.decodeCode(code.slice(0,-20)));assert.throws(()=>T.decodeCode(code.replace('TREINOPRO1.e','TREINOPRO1.f')));assert.throws(()=>T.decodeCode('bom dia'),/Não encontrei/);});
test('IMC',()=>assert.equal(T.bmi(72.5,175),23.7));
