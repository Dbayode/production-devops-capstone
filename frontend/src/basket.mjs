export function clamp(value,stock){
  return Number.isSafeInteger(value) ? Math.max(0,Math.min(value,stock)) : 0
}
export function selection(items,query,max,sort){
  const matches=items.filter(p=>p.name.toLowerCase().includes(query.trim().toLowerCase()) &&
    (max==='' || Number(p.price)<=Number(max)))
  return sort ? matches.sort((a,b)=>Number(sort)*(a.price-b.price)) : matches
}
export function summary(items,cart){
  const lines=items.map(p=>({...p,qty:clamp(cart[p.id],p.stock)})).filter(p=>p.qty)
  return {lines,count:lines.reduce((n,p)=>n+p.qty,0),
    pennies:lines.reduce((n,p)=>n+Math.round(p.price*100)*p.qty,0)}
}
