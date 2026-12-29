const sample=[
 ['Refund · 184','lookup approve refund','approved','lookup refund','approved',810],
 ['Inventory · BLR','stock','42 units','stock','42 units',420],
 ['Shipment · 792','lookup track','in transit','lookup track email','in transit',1200],
 ['Pickup · DEL','slots reserve','confirmed','slots reserve','confirmed',1850,true],
 ['Quote · 092','pricing','₹650','pricing','₹560',630],
 ['Check-in · 118','verify issue','seat 7A','verify issue','seat 7A',2380],
 ['Exchange · 223','lookup swap','success','lookup swap','success',950],
 ['Balance · 534','verify ledger','310 points','verify ledger','310 points',710,true]
].map(([id,steps,fact,tools,answer,ms,fail],i)=>({
 id,allowed:steps.split(' '),required:steps.split(' '),facts:[fact],
 base:{tools:steps.split(' '),answer:fail?'unavailable':fact,ms:570+i*145},
 next:{tools:tools.split(' '),answer,ms}
}))
if(typeof module!=='undefined') module.exports=sample
sample[0].maxSlowdownMs=150
Object.assign(sample[6],{exact:'success',maxCalls:2,arguments:{swap:{quantity:1}}})
sample[6].base.args=[{},{quantity:1}]
sample[6].next.args=[{},{quantity:1}]
