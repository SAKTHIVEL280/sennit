// Exercise the actual inline scripts using a minimal DOM. No renderer or network.
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict')
const html=fs.readFileSync(process.argv[2]||'Sennit-review.html','utf8')
const scripts=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1])
assert.equal(scripts.length,2)
function mount(){
  let focused
  function node(){
    return {children:[],dataset:{},value:'',focus(){focused=this},scrollIntoView(){},
      clientWidth:0,scrollLeft:0,getBoundingClientRect(){return {left:0,right:0}},
      setAttribute(k,v){this[k]=v},getAttribute(k){return this[k]},
      appendChild(b){this.children.push(b)},click(){if(!this.disabled)this.onclick()}}
  }
  const ids={}
  for(const [,id] of html.matchAll(/ id="([^"]+)"/g)){
    assert(!ids[id],id)
    ids[id]=node()
  }
  Object.defineProperty(ids,'focused',{get:()=>focused})
  const document={getElementById:k=>ids[k],createElement:node,get activeElement(){return focused}}
  for(const script of scripts)vm.runInNewContext(script,{document})
  return ids
}
const keys=['compare','question','check']
let failures=0
function test(label,fn){
  try{fn();console.log('PASS',label)}
  catch(e){console.log('FAIL',label,e.message);failures++}
}
function type(d,s){d.note.value=s;d.note.oninput?.()}
test('typing a question then changing interest preserves the active draft',()=>{
 const d=mount()
 type(d,'Where is the passage?')
 d.interest.value='compare';d.interest.onchange()
 d.saveStep.click()
 assert.equal(d.pending.textContent,'Where is the passage?')
})
test('resuming keeps both the source and the next step visible',()=>{
 const d=mount()
 d.saveStep.click()
 const source=d.picked.textContent,note=d.pending.textContent
 d.resumeStep.click()
 assert.ok(d.picked.textContent.includes(source), 'source disappeared')
 assert.equal(d.pending.textContent,note)
})
test('skip clears drafts and never resumes a skipped sample',()=>{
 const d=mount()
 for(const k of keys){d[k].click();type(d,'discard this')}
 d.skipSetup.click();assert.ok(d.resumeStep.hidden)
 d.editSetup.click()
 for(const k of keys){d[k].click();assert.notEqual(d.note.value,'discard this')}
})
test('all 48 role, interest and explicit choice paths',()=>{
 for(const role of ['',...keys])for(const interest of ['',...keys]){
  const d=mount()
  d.role.value=role;d.interest.value=interest;d.role.onchange()
  assert.equal(d[interest||role||'question']['aria-pressed'],'true')
  for(const k of keys){
   d[k].click();d.role.value='compare';d.role.onchange()
   assert.equal(d[k]['aria-pressed'],'true')
   type(d,'<sample>'+k)
   d.saveStep.click();assert.equal(d.pending.textContent,'<sample>'+k)
   const source=d.picked.textContent
   d.resumeStep.click();assert.notEqual(d.picked.textContent,source)
   d.editSetup.click();assert.equal(d.setupFields.hidden,false)
  }
  d.check.click();assert.equal(d.note.value,'<sample>check')
  d.automatic.click();assert.equal(d[interest||'compare']['aria-pressed'],'true')
 }
})
test('24 layout states keep the selected page through reset and undo',()=>{
 const d=mount()
 d.strip.children[2].click()
 for(const edge of ['left','right','bottom','top'])for(const compact of [true,false])
 for(const size of ['touch','dense','comfortable']){
  d.edge.value=edge;d.compact.checked=compact;d.size.value=size;d.size.onchange()
  const v=d.scene.dataset
  assert.deepEqual([v.edge,v.small,v.size],[edge,compact?'yes':'no',size])
  assert.equal(d.location.textContent,'map.example')
 }
 d.edge.value='right';d.edge.onchange();d.reset.click();assert.equal(d.edge.value,'top')
 d.undo.click();assert.equal(d.edge.value,'right');assert.equal(d.location.textContent,'map.example')
})
test('skip discards only unsaved edits across all 9 source and draft pairs',()=>{
 for(const original of keys)for(const editing of keys){
  const d=mount()
  d[original].click()
  const source=d.sampleLinks.textContent
  type(d,'Saved in '+original)
  d.saveStep.click()
  d.editSetup.click()
  d[editing].click()
  type(d,'Abandoned edit')
  d.skipSetup.click()
  assert.equal(d.pending.textContent,'Saved in '+original)
  assert.equal(d.picked.textContent,source)
  assert.equal(d.resumeStep.hidden,false)
  d.resumeStep.click()
  assert.ok(d.picked.textContent.includes(source))
  d.editSetup.click()
  for(const k of keys){
   d[k].click()
   assert.notEqual(d.note.value,'Abandoned edit')
   if(k===original)assert.equal(d.note.value,'Saved in '+original)
  }
 }
})
test('choosing automatic suggestions moves keyboard focus before the trigger vanishes',()=>{
 const d=mount()
 d.check.click()
 d.automatic.focus()
 d.automatic.click()
 assert.ok(d.automatic.hidden)
 assert.equal(d.focused,d.question)
})
test('undoing the last layout edit leaves focus on an enabled control',()=>{
 const d=mount()
 d.edge.value='bottom';d.edge.onchange()
 d.undo.focus();d.undo.click()
 assert.ok(d.undo.disabled)
 assert.equal(d.focused,d.edge)
})
test('undo restores the prior layout after every distinct pair of 24 states',()=>{
 const d=mount()
 const states=[]
 for(const edge of ['left','right','bottom','top'])for(const compact of [true,false])
 for(const size of ['touch','dense','comfortable'])states.push([edge,compact,size])
 function apply([edge,compact,size]){
  d.edge.value=edge;d.compact.checked=compact;d.size.value=size;d.size.onchange()
 }
 for(const from of states)for(const to of states){
  if(from===to)continue
  apply(from);apply(to)
  d.strip.children[3].click()
  d.undo.click()
  assert.deepEqual([d.edge.value,d.compact.checked,d.size.value],from)
  assert.equal(d.location.textContent,'schedule.example')
 }
})
test('changing orientation reveals the active tab within a narrow horizontal strip',()=>{
 const d=mount(), strip=d.strip
 d.edge.value='left';d.edge.onchange()
 strip.children[3].click()
 strip.clientWidth=200
 strip.getBoundingClientRect=()=>({left:20,right:220})
 const selected=strip.children[3]
 selected.getBoundingClientRect=()=>({left:330-strip.scrollLeft,right:420-strip.scrollLeft})
 d.edge.value='top';d.edge.onchange()
 assert.ok(selected.getBoundingClientRect().right<=220,'active tab is clipped on the right')
 strip.scrollLeft=400
 d.compact.checked=true;d.compact.onchange()
 assert.ok(selected.getBoundingClientRect().left>=20,'active tab is clipped on the left')
})
process.exitCode=failures?1:0
