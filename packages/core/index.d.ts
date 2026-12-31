export type Item = {description:string;quantity:string;unitPrice:string};
export type Quote = {id:string;number:string;client:string;date:string;validity:string;notes:string;discount:string;items:Item[];status:'Rascunho'|'Enviado'|'Aprovado'|'Recusado'};
export type Company = {name:string;contact:string};
export function parseDecimal(value:string):number;
export function moneyCents(value:string):number;
export function totals(items:Item[],discount?:string):{lines:(Omit<Item,'quantity'>&{quantity:number;unitCents:number;lineCents:number})[];subtotal:number;discountCents:number;total:number};
export function brl(cents:number):string;
export function escapeHtml(value:unknown):string;
export function quoteHtml(quote:Quote,company:Company):string;
