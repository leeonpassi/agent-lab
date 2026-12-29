const $=id=>document.getElementById(id)
let data=sample,focusIssue=''
function add(parent,tag,text){
 const el=document.createElement(tag);el.textContent=text;parent.append(el);return el
}
function render(){
 const budget=+$('limit').value,rows=evaluate(data,budget)
 $('source').textContent=(data===sample?'Synthetic demo':'Imported suite')+' · '+rows.length+' paired traces · Same rubric for both versions'
 $('value').textContent=budget+' ms'
 const audit=report(rows,budget)
 const ok=audit.next.passed===rows.length
 $('gate').className=ok?'':'bad'
 $('gate').textContent=(ok?'PASS':'BLOCK · '+(rows.length-audit.next.passed)+' failed')+'   /   p95 latency '+audit.base.p95ms+' → '+audit.next.p95ms+' ms'
 $('diagnosis').textContent=audit.slower+' slower cases · Tool calls '+audit.base.calls+' → '+audit.next.calls
 $('issues').replaceChildren()
 for(const [kind,count] of Object.entries(audit.failures)){
   const b=add($('issues'),'button',kind+' ('+count+')')
   b.setAttribute('aria-pressed',String(kind===focusIssue))
   b.onclick=()=>{focusIssue=kind===focusIssue?'':kind;$('filter').selectedIndex=0;render()}
 }
 $('metrics').replaceChildren()
 for(const [name,n] of [['Baseline pass',rows.filter(r=>r.base.pass).length],['Candidate pass',rows.filter(r=>r.next.pass).length],['Regressions',rows.filter(r=>r.change==='Regression').length],['Fixed',rows.filter(r=>r.change==='Fixed').length]]){
 const card=add($('metrics'),'section',name);add(card,'b',n+' / '+rows.length);add(card,'progress','').value=n/rows.length
 }
 $('list').replaceChildren()
 rows.forEach((r,i)=>{
 if(focusIssue&&!r.next.issues.some(issue=>issue.split(' · ')[0]===focusIssue))return
 if($('filter').selectedIndex&&$('filter').value!==r.change)return
 const d=add($('list'),'details',''),s=add(d,'summary','')
 add(s,'span',r.id);add(s,'small',r.base.ms+' → '+r.next.ms+' ms');add(s,'em',r.change).className=r.next.pass?'':'bad'
 add(d,'p','Required order · '+data[i].required.join(' → ')+' | Allowed · '+data[i].allowed.join(', ')+' | Expected text · '+data[i].facts.join(', '))
 const {arguments:args,exact,maxCalls,forbidden,maxSlowdownMs}=data[i]
 const rules=JSON.stringify({args,exact,maxCalls,forbidden,maxSlowdownMs})
 if(rules!=='{}')add(d,'pre',rules)
 const body=add(d,'article','')
 for(const [label,t] of [['BASELINE',r.base],['CANDIDATE',r.next]])add(body,'pre',[label,t.tools.map((name,j)=>name+(t.args?' '+JSON.stringify(t.args[j]):'')).join(' → '),'Answer · '+t.answer,'',...t.issues.length?t.issues:['Passed']].join('\n'))
 })
 if(!$('list').children.length)$('list').textContent='No cases match.'
}
$('limit').oninput=$('filter').onchange=()=>{focusIssue='';render()}
$('reset').onclick=()=>location.reload()
$('load').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 try{const f=e.target.files[0];if(!f)return;if(f.size>2000000)throw Error('2 MB maximum')
 const next=JSON.parse(await f.text());evaluate(next);data=next;focusIssue='';$('filter').selectedIndex=0;$('error').textContent='';render()}
 catch(err){$('error').textContent=err instanceof SyntaxError?'Invalid JSON':err.message}finally{e.target.value=''}
}
function download(payload,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
$('save').onclick=()=>download(data,'suite.json')
$('report').onclick=()=>download(report(evaluate(data,+$('limit').value),+$('limit').value),'report.json')
render()
