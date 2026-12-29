const assert=require('node:assert/strict'), evaluate=require('./evaluate'), data=require('./sample')
const r=evaluate(data)
assert.deepEqual(r.map(t=>t.change),['Regression','Stable','Regression','Fixed','Regression','Regression','Stable','Fixed'])
assert.equal(evaluate(data,2400)[5].change,'Stable')
assert.throws(()=>evaluate([...data,...data]))
assert.throws(()=>evaluate([{...data[0],next:{}}]))
assert.throws(()=>evaluate([],0))
assert.equal(evaluate([{...data[0],next:{...data[0].base,tools:['approve','lookup','refund']}}])[0].change,'Regression')
console.log('Evaluation tests passed')
const strict={id:'private-id',required:['reserve'],allowed:['reserve'],arguments:{reserve:{qty:1}},facts:[],exact:'approved',forbidden:['denied'],maxCalls:1,
 base:{tools:['reserve'],args:[{qty:1}],answer:'approved',ms:100},
 next:{tools:['reserve'],args:[{qty:1}],answer:'approved',ms:100}}
const run=change=>evaluate([{...strict,next:{...strict.next,...change}}])[0]
assert.equal(run({}).change,'Stable')
for(const bad of [{args:undefined},{args:[{qty:2}]},{args:[{qty:1,extra:1}]},{answer:'not approved'},{tools:['reserve','reserve'],args:[{qty:1},{qty:1}]}]){
 if(bad.args===undefined&&'args' in bad)assert.throws(()=>run(bad))
 else assert.equal(run(bad).change,'Regression')
}
assert.throws(()=>evaluate([{...strict,misspelled:true}]))
assert.throws(()=>run({answer:'x'.repeat(16385)}))
assert.equal(run({answer:'denied'}).next.issues.length,2)
const safe=evaluate.report([run({answer:'denied'})],2000)
assert(!/private-id|approved|denied|reserve/.test(JSON.stringify(safe)))
const {spawnSync}=require('node:child_process')
const fs=require('node:fs'),path=require('node:path')
const tmp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'suite-'))
const file=path.join(tmp,'suite.json')
try{
 for(const [input,status] of [[JSON.stringify([strict]),0],[JSON.stringify(data),1],['private-id',2]]){
  fs.writeFileSync(file,input)
  const p=spawnSync(process.execPath,[require.resolve('./evaluate'),file],{encoding:'utf8'})
  assert.equal(p.status,status)
  assert(!p.stdout.includes('private-id')&&!p.stderr.includes('private-id'))
 }
}finally{fs.unlinkSync(file);fs.rmdirSync(tmp)}
console.log('Strict contracts, report privacy and CLI status checks passed')
const paired=ms=>evaluate([{...strict,maxSlowdownMs:50,next:{...strict.next,ms}}])[0]
assert.equal(paired(150).change,'Stable')
assert.equal(paired(151).change,'Regression')
assert.equal(evaluate.report([paired(151)],2000).failures['Paired latency budget exceeded'],1)
assert.throws(()=>evaluate([{...strict,maxSlowdownMs:-1}]))
