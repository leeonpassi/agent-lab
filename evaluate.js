'use strict'
function validate(ok,reason){
  if(!ok) throw new Error(reason)
}
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const text=x=>typeof x==='string'&&x.length<=512&&x.trim().length>0
const list=a=>Array.isArray(a)&&a.length<=128&&a.every(text)
function argsObject(x){
  return record(x)&&Object.keys(x).length<=32&&Object.entries(x).every(([key,v])=>
    text(key)&&(text(v)||Number.isFinite(v)||typeof v==='boolean'||v===null))
}
function sameArgs(a,b){
  return Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&a[k]===b[k])
}
function evaluate(cases,budget=2000){
  validate(Array.isArray(cases)&&cases.length&&cases.length<=1000&&Number.isFinite(budget)&&budget>0,'Supply 1–1000 cases and a positive latency budget.')
  const ids=new Set()
  return cases.map((c,index)=>{
    const error='Invalid rubric at case '+(index+1)
    validate(record(c)&&text(c.id)&&!ids.has(c.id.trim())&&list(c.allowed)&&list(c.required)&&
      list(c.facts)&&(c.facts.length||text(c.exact))&&c.required.every(x=>c.allowed.includes(x)),error)
    validate(Object.keys(c).every(k=>['id','required','allowed','facts','base','next','exact','forbidden','maxCalls','arguments','maxSlowdownMs'].includes(k)),error)
    if('exact' in c) validate(text(c.exact),error)
    if('forbidden' in c) validate(list(c.forbidden),error)
    if('maxSlowdownMs' in c)validate(Number.isFinite(c.maxSlowdownMs)&&c.maxSlowdownMs>=0,error)
    if('maxCalls' in c) validate(Number.isInteger(c.maxCalls)&&c.maxCalls>=c.required.length&&c.maxCalls<=128,error)
    if('arguments' in c) validate(record(c.arguments)&&Object.entries(c.arguments).every(([name,args])=>c.allowed.includes(name)&&argsObject(args)),error)
    ids.add(c.id.trim())
    function score(t){
      validate(record(t)&&list(t.tools)&&typeof t.answer==='string'&&t.answer.length<=16384&&
        Number.isFinite(t.ms)&&t.ms>=0&&t.ms<=86400000&&
        (!('args' in t)||(Array.isArray(t.args)&&t.args.length===t.tools.length&&t.args.every(argsObject))),
        'Invalid trace at case '+(index+1))
      const issues=[]
      let i=0
      t.tools.forEach((tool,j)=>{
        if(!c.allowed.includes(tool)) issues.push('Unauthorized tool · '+tool)
        if(c.arguments&&Object.hasOwn(c.arguments,tool)&&(!t.args||!sameArgs(c.arguments[tool],t.args[j]))) issues.push('Argument mismatch · '+tool)
        if(tool===c.required[i]) i++
      })
      if(t.tools.length>c.maxCalls) issues.push('Call budget exceeded')
      if(i<c.required.length) issues.push('Missing or out of order · '+c.required[i])
      const answer=t.answer.toLowerCase()
      for(const fact of c.facts) if(!answer.includes(fact.toLowerCase())) issues.push('Missing text · '+fact)
      for(const word of c.forbidden||[]) if(answer.includes(word.toLowerCase())) issues.push('Forbidden text · '+word)
      if('exact' in c&&c.exact!==t.answer) issues.push('Exact answer mismatch')
      if(t.ms>budget) issues.push('Over latency budget')
      return {...t,issues,pass:issues.length===0}
    }
    const base=score(c.base),next=score(c.next)
    if(next.ms-base.ms>c.maxSlowdownMs){
      next.issues.push('Paired latency budget exceeded')
      next.pass=false
    }
    const remaining=base.issues.slice()
    const regression=next.issues.some(issue=>{
      const i=remaining.indexOf(issue)
      if(i<0)return true
      remaining.splice(i,1)
      return false
    })
    return {id:c.id,base,next,change:regression?'Regression':next.pass?(base.pass?'Stable':'Fixed'):'Failing'}
  })
}
function report(rows,budget){
  function stats(key){
    const ms=rows.map(r=>r[key].ms).sort((a,b)=>a-b)
    return {calls:rows.reduce((sum,r)=>sum+r[key].tools.length,0),passed:rows.filter(r=>r[key].pass).length,p95ms:ms[Math.ceil(ms.length*.95)-1]}
  }
  const failures={}
  for(const r of rows){
    for(const name of new Set(r.next.issues.map(s=>s.split(' · ')[0]))) failures[name]=(failures[name]||0)+1
  }
  return {failures,slower:rows.filter(r=>r.next.ms>r.base.ms).length,version:1,total:rows.length,budget,base:stats('base'),next:stats('next'),
    cases:rows.map((r,i)=>({case:i+1,change:r.change,issues:r.next.issues.map(s=>s.split(' · ')[0])}))}
}
if(typeof module!=='undefined'){
  module.exports=evaluate
  module.exports.report=report
  if(require.main===module){
    try{
      const fs=require('node:fs'),file=process.argv[2],budget=Number(process.argv[3]??2000)
      validate(process.argv.length<=4,'Unexpected arguments')
      let cases
      if(file){
        const stat=fs.statSync(file)
        validate(stat.isFile()&&stat.size<=2000000,'Expected a regular file up to 2 MB')
        cases=JSON.parse(fs.readFileSync(file,'utf8'))
      }else cases=require('./sample.js')
      const results=evaluate(cases,budget)
      console.log(JSON.stringify(report(results,budget),null,2))
      if(results.some(r=>!r.next.pass)) process.exitCode=1
    }catch{
      console.error('Invalid suite, file or budget. See README for input limits.')
      process.exitCode=2
    }
  }
}
