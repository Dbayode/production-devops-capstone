import assert from 'node:assert/strict'
import {summary,clamp,selection} from './src/basket.mjs'
const list=[{id:1,name:'Laptop',price:850,stock:10},{id:2,name:'Mouse',price:25,stock:50}]
assert.equal(clamp(-1,10),0)
assert.equal(clamp(11,10),10)
assert.equal(clamp(2,0),0)
assert.equal(summary(list,{1:1,2:2}).pennies,90000)
assert.equal(summary(list,{2:51,7:22}).count,50)
assert.equal(selection(list,' MOUSE ','','').length,1)
assert.equal(selection(list,'','25','').length,1)
assert.equal(selection(list,'','','1')[0].id,2)
assert.equal(selection(list,'','','-1')[0].id,1)
console.log('9 checks passed')
