// Every menu and popover stays inside the window: node popups.cjs chromium|gecko
const {URL,open}=require('./browser.cjs');
const U=URL+'#clock=2026-12-24T14:32&theme=light&';
const run=async(name,b)=>{const p=await b.newPage();let n=0;const bad=[];
for(const w of [500,900,1280]){await p.setViewport({width:w,height:700});for(const d of ['example','worst'])for(const e of ['left','top'])for(const c of [false,true])for(const k of ['pickup','menu','find','icons','spaces']){
await p.goto('about:blank');await p.goto(U+`screen=${k==='icons'?'space':'window'}&edge=${e}&compact=${c}&data=${d}`);
const r=await p.evaluate((k)=>{let b=[...document.querySelectorAll(`[data-k="${k}"]`)].find(x=>x.offsetParent);if(!b){if(k!=='pickup')return 'skip';document.querySelector('.tools [data-k=menu]').click();b=document.querySelector('.pop [data-do=pickup]');}b.click();const o=[...document.querySelectorAll('.pop')].pop(),W=document.querySelector('.win').getBoundingClientRect(),q=o.getBoundingClientRect();return [o.scrollWidth>o.clientWidth&&'clipped sideways',(q.right>W.right+1||q.left<W.left-1||q.bottom>W.bottom+1)&&'outside the window'].filter(Boolean).join(', ')},k);
if(r==='skip')continue;n++;if(r)bad.push(`${w} ${d} ${e} compact=${c} ${k}: ${r}`)}}
await p.setViewport({width:1280,height:800});await p.goto('about:blank');await p.goto(U+'screen=window&edge=left&compact=false');await (await p.$('.tools [data-k=pickup]')).click();await new Promise(r=>setTimeout(r,300));await p.keyboard.type('Compare plots near the road');
console.log(name,n-bad.length,'popovers fit,',bad.length,'do not');bad.forEach(x=>console.log('  ',x));process.exitCode=bad.length?1:0;await b.close()};
open(process.argv[2]).then(b=>run(process.argv[2],b)).catch(x=>{console.log(process.argv[2],x.message);process.exit(1)});
