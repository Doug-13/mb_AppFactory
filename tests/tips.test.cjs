const {test}=require('node:test');
const assert=require('node:assert/strict');
const {SOURCES,TOPICS,TIPS,STATS,tipOfDay}=require('../packages/training/tips');
test('toda dica e todo número têm fonte com link seguro',()=>{for(const x of [...TIPS,...STATS]){const s=SOURCES[x.source];assert.ok(s,x.id);assert.match(s.url,/^https:\/\//);assert.ok(x.text.length>0&&x.text.length<=220,x.id);}});
test('dicas sem repetição e em todos os temas',()=>{const ids=[...TIPS,...STATS].map(x=>x.id);assert.equal(new Set(ids).size,ids.length);for(const t of TOPICS)assert.ok(t.id==='numeros'?STATS.length:TIPS.some(x=>x.topic===t.id),t.id);assert.ok(TIPS.every(x=>TOPICS.some(t=>t.id===x.topic)));});
test('dica do dia vale o dia inteiro e passa por todas',()=>{const at=(d,h)=>tipOfDay(new Date(2027,0,d,h).getTime()).id;assert.equal(at(5,0),at(5,23));assert.notEqual(at(5,23),at(6,0));assert.equal(new Set(TIPS.map((_,i)=>at(1+i,12))).size,TIPS.length);});
test('gráficos usam porcentagens válidas',()=>{for(const s of STATS)for(const b of s.bars??[])assert.ok(b.value>0&&b.value<=100,s.id);});
