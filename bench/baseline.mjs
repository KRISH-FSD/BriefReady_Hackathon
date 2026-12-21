import {analyse} from '../frontend/src/analysis.ts'
import requests from './requests.json' with {type:'json'}
let misses=0, extra=0
const start=performance.now()
for(const [text,expected] of requests){
 const tasks=analyse(text).filter(i=>i.task&&i.status==='Confirmed').map(i=>i.quote)
 if(expected&&!tasks.includes(expected))misses++
 extra+=tasks.filter(t=>t!==expected).length
 console.log(text,tasks)
}
console.log({misses,extra,ms:performance.now()-start})