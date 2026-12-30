import {createElement as h,useState,useEffect,useRef} from 'react'
import {ShoppingBag, Plus, Minus, X, Search, Laptop, Mouse, Keyboard, Monitor, Cable, Package} from 'lucide-react'
import {getProducts} from './services/api.js'
import {clamp,selection,summary} from './basket.mjs'
import './store.css'

const key='techmart.basket.v1'
const money=new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'})
function readCart(){
  try {
    const data=JSON.parse(localStorage.getItem(key))
    if(data && typeof data==='object' && !Array.isArray(data)) return data
  } catch { /* private browsing */ }
  return {}
}
function art(name){
  const [Icon,bg]=[[/laptop/i,Laptop,'#dfeaff'],[/mouse/i,Mouse,'#ffe3d0'],
    [/keyboard/i,Keyboard,'#d6f4e8'],[/monitor/i,Monitor,'#ece2ff'],
    [/dock/i,Cable,'#fff0be']].find(([re])=>re.test(name))?.slice(1) || [Package,'#eee']
  return h('div',{className:'illustration',style:{background:bg}},h(Icon,{size:84,strokeWidth:1.25}))
}
export default function Store(){
  const [items,setItems]=useState([])
  const [status,setStatus]=useState('loading')
  const [attempt,retry]=useState(0)
  const [query,search]=useState('')
  const [max,limit]=useState('')
  const [sort,order]=useState('')
  const [cart,setCart]=useState(readCart)
  const dialog=useRef(null)
  useEffect(()=>{
    let active=true
    getProducts().then(data=>{
      if(!Array.isArray(data)) throw Error('Expected product list')
      if(active){setItems(data);setStatus('ready')}
    }).catch(()=>{if(active)setStatus('error')})
    return ()=>{active=false}
  },[attempt])
  useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(cart))}catch{/* session only */}},[cart])
  const {lines,count,pennies}=summary(items,cart)
  const shown=selection(items,query,max,sort)
  function change(p,amount){
    setCart(old=>({...old,[p.id]:clamp(clamp(old[p.id],p.stock)+amount,p.stock)}))
  }
  const button=(label,action,child,disabled=false)=>h('button',{type:'button','aria-label':label,onClick:action,disabled},child)
  const reset=()=>{search('');limit('');order('')}
  return h('div',{className:'tm'},
    h('header',null,h('strong',null,h(ShoppingBag),'TechMart'),
      button('Open basket, '+count+' items',()=>dialog.current.showModal(),'Basket · '+count)),
    h('main',null,
      h('section',null,h('small',null,'TECHMART   /   DESK ESSENTIALS'),h('h1',null,'Build your workspace.'),
        h('p',null,'Computers, displays and accessories for your desk.')),
      h('div',{className:'tools'},
        h('label',null,h(Search,{size:18}),h('input',{type:'search',placeholder:'Search products','aria-label':'Search products',value:query,onChange:e=>search(e.target.value)})),
        h('input',{type:'number',min:0,step:0.01,placeholder:'Max price (£)','aria-label':'Maximum price in pounds',value:max,onChange:e=>limit(e.target.value)}),
        h('select',{'aria-label':'Sort by price',value:sort,onChange:e=>order(e.target.value)},
          ...[['','Featured'],['1','Price: low to high'],['-1','Price: high to low']].map(([value,title])=>h('option',{key:value,value},title))),
        button('Clear filters',reset,'Reset')),
      status==='loading'?h('p',null,'Loading products…'):status==='error'?
        h('p',{role:'alert'},'Could not load the catalogue. ',button('Retry',()=>{setStatus('loading');retry(attempt+1)},'Retry')):
        h('h2',{'aria-live':'polite'},shown.length?'Products ('+shown.length+')':'No matching products'),
      h('div',{className:'grid'},...shown.map(p=>{
        const full=clamp(cart[p.id],p.stock)>=p.stock
        return h('article',{key:p.id},art(p.name),h('h3',null,p.name),
          h('b',null,money.format(p.price)),h('p',null,p.stock?p.stock+' in stock':'Out of stock'),
          button('Add '+p.name,()=>change(p,1),!p.stock?'Sold out':full?'Stock limit reached':'Add to basket',full))
      }))),
    h('dialog',{ref:dialog,'aria-label':'Shopping basket'},
      h('div',{className:'line'},h('h2',null,'Your basket'),button('Close basket',()=>dialog.current.close(),h(X))),
      !count&&h('p',null,'Your basket is empty.'),
      ...lines.map(p=>h('div',{key:p.id,className:'line'},
        h('div',null,p.name,h('p',null,money.format(Math.round(p.price*100)*p.qty/100))),
        button('Decrease '+p.name,()=>change(p,-1),h(Minus,{size:16})),p.qty,
        button('Increase '+p.name,()=>change(p,1),h(Plus,{size:16}),p.qty>=p.stock),
        button('Remove '+p.name,()=>change(p,-p.qty),h(X,{size:16})))),
      h('h3',{'aria-live':'polite'},'Subtotal   '+money.format(pennies/100)),
      button('Continue shopping',()=>dialog.current.close(),'Continue shopping')))
}
