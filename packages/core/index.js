'use strict';
function parseDecimal(value) {
  const s = String(value).trim();
  if (!/^\d+(?:[.,]\d{1,3})?$/.test(s)) throw new Error('Informe um número válido.');
  const n = Number(s.replace(',', '.'));
  if (!Number.isFinite(n) || n > 9999999) throw new Error('Valor fora do limite.');
  return n;
}
function moneyCents(value) {
  const s = String(value).trim();
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(s)) throw new Error('Informe um valor com até duas casas decimais.');
  const [whole, fraction = ''] = s.replace(',', '.').split('.');
  const n = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(n) || n > 999999999) throw new Error('Valor fora do limite.');
  return n;
}
function totals(items, discount = '0') {
  if (!Array.isArray(items) || !items.length || items.length > 200) throw new Error('Inclua de 1 a 200 itens.');
  const lines = items.map(item => {
    if (!item.description.trim()) throw new Error('Preencha a descrição de todos os itens.');
    const quantity = parseDecimal(item.quantity);
    if (quantity <= 0) throw new Error('A quantidade deve ser maior que zero.');
    const unitCents = moneyCents(item.unitPrice);
    const lineCents = Number((BigInt(Math.round(quantity * 1000)) * BigInt(unitCents) + 500n) / 1000n);
    if (!Number.isSafeInteger(lineCents) || lineCents > 999999999999) throw new Error('Total do item fora do limite.');
    return {...item, quantity, unitCents, lineCents};
  });
  const subtotal = lines.reduce((sum,item)=>sum+item.lineCents,0);
  const percent = parseDecimal(discount || '0');
  if (percent > 100) throw new Error('O desconto deve estar entre 0 e 100%.');
  if (subtotal > 999999999999) throw new Error("Subtotal fora do limite.");
  const discountCents = Number((BigInt(subtotal) * BigInt(Math.round(percent*1000)) + 50000n) / 100000n);
  return {lines, subtotal, discountCents, total:subtotal-discountCents};
}
function brl(cents) { return (cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}); }
function escapeHtml(value) {return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function quoteHtml(quote, company) {
 const t = totals(quote.items,quote.discount);
 const e=escapeHtml;
 const rows=t.lines.map(i=>'<tr><td>'+e(i.description)+'</td><td>'+e(i.quantity)+'</td><td>'+e(brl(i.unitCents))+'</td><td>'+e(brl(i.lineCents))+'</td></tr>').join('');
 return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>@page{margin:28px}body{font-family:Arial,sans-serif;color:#172b4d;font-size:13px}h1{font-size:26px;color:#2058ae}table{border-collapse:collapse;width:100%;margin:24px 0}th,td{padding:10px;border-bottom:1px solid #dce4ef;text-align:left}th{background:#edf3fa}td:first-child{max-width:280px;overflow-wrap:anywhere}p{white-space:pre-wrap;overflow-wrap:anywhere}.total{font-size:21px;font-weight:bold}tr{page-break-inside:avoid}</style></head><body><h1>Orçamento '+e(quote.number)+'</h1><p><strong>'+e(company.name||'Prestador de serviços')+'</strong>\n'+e(company.contact||'')+'</p><p>Cliente: '+e(quote.client)+'\nEmissão: '+e(quote.date)+'\nValidade: '+e(quote.validity||'A combinar')+'</p><table><thead><tr><th>Descrição</th><th>Qtd.</th><th>Unitário</th><th>Total</th></tr></thead><tbody>'+rows+'</tbody></table><p>Subtotal: '+e(brl(t.subtotal))+'\nDesconto: '+e(brl(t.discountCents))+'</p><p class="total">Total: '+e(brl(t.total))+'</p><p>'+e(quote.notes||'')+'</p></body></html>';
}
module.exports={parseDecimal,moneyCents,totals,brl,escapeHtml,quoteHtml};
