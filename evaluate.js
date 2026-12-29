'use strict'
function evaluate(cases, budget=2000) {
  if (!Array.isArray(cases)||!cases.length||cases.length>1000||!Number.isFinite(budget)||budget<=0) throw Error('Supply 1–1000 cases and a positive latency budget.')
  const ids=new Set()
  function strings(a) {
    return Array.isArray(a)&&a.every(x=>typeof x==='string'&&x.trim().length>0)
  }
  return cases.map(c=>{
    if(!c||typeof c.id!=='string'||!c.id.trim()||ids.has(c.id)||!strings(c.required)||!strings(c.allowed)||!strings(c.facts)||!c.facts.length||c.required.some(x=>!c.allowed.includes(x))) throw Error('Invalid or duplicate case / invalid rubric')
    ids.add(c.id)
    function score(t){
      if(!t||!strings(t.tools)||typeof t.answer!=='string'||!Number.isFinite(t.ms)||t.ms<0) throw Error('Invalid trace in '+c.id)
      const issues=[]
      let i=0
      for(const tool of t.tools){
        if(!c.allowed.includes(tool)) issues.push('Unauthorized tool · '+tool)
        if(tool===c.required[i]) i++
      }
      if(i<c.required.length) issues.push('Missing or out of order · '+c.required[i])
      for(const fact of c.facts) if(!t.answer.toLowerCase().includes(fact.toLowerCase())) issues.push('Missing text · '+fact)
      if(t.ms>budget) issues.push('Over latency budget')
      return {...t,issues,pass:issues.length===0}
    }
    const base=score(c.base), next=score(c.next)
    const added=next.issues.filter(x=>!base.issues.includes(x))
    return {id:c.id,base,next,change:added.length?'Regression':next.pass?(base.pass?'Stable':'Fixed'):'Failing'}
  })
}
if(typeof module!=='undefined'){
  module.exports=evaluate
  if(require.main===module){
    const cases=process.argv[2]?JSON.parse(require('node:fs').readFileSync(process.argv[2],'utf8')):require('./sample.js')
    const results=evaluate(cases,Number(process.argv[3]??2000))
    console.log(JSON.stringify(results,null,2))
    if(results.some(r=>!r.next.pass)) process.exitCode=1
  }
}
