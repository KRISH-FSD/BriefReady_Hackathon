import {readFileSync} from 'node:fs'
import {analyse} from '../frontend/src/analysis.ts'
import assert from 'node:assert/strict'
const cases=readFileSync(new URL('./cases.jsonl',import.meta.url),'utf8').trim().split('\n').map(line=>JSON.parse(line))
assert.equal(new Set(cases.map(c=>c.id)).size,41)
const failed=[]
for (const c of cases){
 const rows=analyse(c.text)
 for(const row of rows){
 if(row.status==='Missing') assert.equal(row.quote,'')
 else {
 assert.ok(row.evidence?.length,c.id)
 for(const span of row.evidence)assert.equal(c.text.slice(span.start,span.end),span.quote,c.id)
 }
 }
 const has=(term,status,polarity)=>rows.some(i=>i.quote.toLowerCase().includes(term.toLowerCase())&&i.status.toLowerCase()===status&&(!polarity||i.polarity===polarity))
 if(c.has?.some(args=>!has(...args))||c.not_confirmed?.some(t=>has(t,'confirmed'))||c.conflict&&!rows.some(i=>i.conflict===c.conflict)||c.missing?.some(k=>!rows.some(i=>i.status==='Missing'&&i.label.toLowerCase()===k)))failed.push(c.id)
}
console.log('Intelligence cases passed',cases.length-failed.length,'/',cases.length,'outstanding',failed.join(', '))
if(process.argv.includes('--strict')&&failed.length)process.exitCode=1