// Real pointer drags in either engine: node drag.cjs chromium|gecko
const {URL,open}=require('./browser.cjs');const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const e=process.argv[2],b=await open(e);
const p=await b.newPage();await p.setViewport({width:1280,height:800});const errs=[];p.on('pageerror',x=>errs.push(x.message));let n=0,bad=[];const ok=(l,v)=>{v?n++:bad.push(l)};
const at=async h=>{await p.goto('about:blank');await p.goto(URL+'#clock=2026-12-24T14:32&screen=window&theme=light&'+h);await wait(200)};
const box=s=>p.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}},s);
const st=()=>p.evaluate(()=>({ess:D.ess[cur().cid].map(t=>t.site),pins:cur().tabs.filter(t=>t.pin).map(t=>t.site),tabs:cur().tabs.filter(t=>!t.pin).map(t=>t.site+(t.group?'*':'')),sel:picked()&&picked().site,msg:document.querySelector('.msg').hidden?'':document.querySelector('.msg span').innerText,drag:!!document.querySelector('.ghost,.dropmark,.lifted,.dragging')}));
const tab=site=>p.evaluate(s=>`.strip [data-flip="${all().find(t=>t.site===s).id}"]`,site);
const drag=async(site,to,shot,cancel)=>{const a=await box(await tab(site)),sx=a.x+Math.min(30,a.w/2),sy=a.y+a.h/2;await p.mouse.move(sx,sy);await p.mouse.down();await p.mouse.move(sx+5,sy-8);await wait(40);const c=typeof to==='function'?await to():to;await p.mouse.move((sx+c.x)/2,(sy+c.y)/2);await p.mouse.move(c.x,c.y);await wait(60);if(shot)const does=await p.evaluate(()=>{const d=document.querySelector('.does');return d&&!d.hidden?d.innerText:''});if(cancel)await p.keyboard.press('Escape');await p.mouse.up();await wait(260);return does};
const mid=async s=>{const r=await box(s);return{x:r.x+r.w/2,y:r.y+r.h/2}};
await at('edge=left');let d=await drag('data',()=>mid('.essentials'),'d1'),s=await st();ok('to Essentials '+JSON.stringify(s),d==='Add to Essentials'&&s.ess.includes('data')&&!s.tabs.join().includes('data')&&/Added to Essentials/.test(s.msg)&&!s.drag);ok('drag does not switch tab '+s.sel,s.sel==='journal');
await p.click('.msg [data-do=undo]');await wait(200);s=await st();ok('undo '+s.tabs,s.tabs[1]==='data*'&&s.ess.length===3);
d=await drag('draft',()=>mid('.pins'),'d2');s=await st();ok('to pins '+d+s.pins,/^Pin to Thesis/.test(d)&&s.pins.includes('draft'));
d=await drag('mail',async()=>{const r=await box('.newtab');return{x:r.x+40,y:r.y-6}});s=await st();ok('Essential to tabs '+d+s.tabs,d==='Remove from Essentials'&&!s.ess.includes('mail')&&s.tabs.at(-1)==='mail');
await at('edge=left');const j=await tab('journal');await drag('catalog',async()=>{const r=await box(j);return{x:r.x+40,y:r.y+4}});s=await st();ok('reorder in group '+s.tabs,s.tabs.slice(0,3).join()==='catalog*,journal*,data*');
await drag('reply',async()=>{const r=await box(j);return{x:r.x+40,y:r.y+4}},'d3');s=await st();ok('joins the group '+s.tabs,s.tabs[1]==='reply*');
d=await drag('data',()=>mid('.essentials'),'',true);s=await st();ok('Escape cancels '+s.ess,!s.ess.includes('data')&&!s.drag);
await drag('data',{x:800,y:500});s=await st();ok('dropped on the page: nothing',s.tabs.includes('data*')&&!s.drag);
await at('edge=top');d=await drag('data',()=>mid('.essentials'),'d4');s=await st();ok('top to Essentials '+d,s.ess.includes('data'));
d=await drag('draft',()=>mid('.pins'));s=await st();ok('top to pins '+d+s.pins,s.pins.includes('draft'));
await at('edge=left&data=none');await p.evaluate(()=>{newTab('mail');newTab('bus');render()});d=await drag('mail',()=>mid('.essentials'),'d5');s=await st();ok('first Essential '+d+s.ess,s.ess.join()==='mail');d=await drag('bus',()=>mid('.pins'));s=await st();ok('first pin '+s.pins,s.pins.join()==='bus');
await at('edge=left&compact=true&hide=icons');d=await drag('data',()=>mid('.essentials'),'d6');s=await st();ok('rail to Essentials '+d,s.ess.includes('data'));
await at('edge=left&data=rtl');d=await drag('data',()=>mid('.essentials'),'d7');s=await st();ok('right to left '+d,s.ess.includes('data'));
await at('edge=left&data=many');await p.evaluate(()=>document.querySelector('.list').scrollTop=0);await wait(50);const top=await p.evaluate(()=>document.querySelector('.list').scrollTop);{const r=await box('.newtab'),a=await box(await tab('journal'));await p.mouse.move(a.x+30,a.y+10);await p.mouse.down();await p.mouse.move(a.x+30,a.y+30);await p.mouse.move(r.x+30,r.y-8);await wait(500);const now=await p.evaluate(()=>document.querySelector('.list').scrollTop);await p.mouse.up();ok('list scrolls while dragging '+now,now>top+40)}
await at('edge=left');await p.evaluate(()=>{while(D.ess.uni.length<12)D.ess.uni.push(mk('bus',{ess:true}));render()});d=await drag('data',()=>mid('.essentials'),'d8');s=await st();ok('twelve is the limit '+d+s.msg,d==='Essentials are full'&&s.ess.length===12&&/hold 12/.test(s.msg));
// the same by menu and keyboard
await at('edge=left');await p.click(await tab('data')+' .hit',{button:'right'});await wait(250);await p.evaluate(()=>document.querySelector('.pop [data-do^="tab:ess/"]').click());await wait(200);s=await st();ok('menu adds Essential',s.ess.includes('data'));
await p.click(await tab('data')+' .hit',{button:'right'});await wait(200);await p.evaluate(()=>document.querySelector('.pop [data-do^="tab:ess/"]').click());await wait(200);s=await st();ok('menu removes it, page stays '+s.tabs,!s.ess.includes('data')&&s.tabs[0]==='data');
await p.click(await tab('guide')+' .hit',{button:'right'});await wait(200);await p.evaluate(()=>document.querySelector('.pop [data-do^="tab:pin/"]').click());await wait(200);s=await st();ok('unpin without a page removes it '+s.tabs,!s.pins.length&&!s.tabs.includes('guide'));
await at('edge=top&compact=true&hide=icons');await p.click('.tools [data-k=menu]');await wait(200);await p.click('.pop [data-do=thistab]');await wait(200);ok('This tab menu',await p.$('.pop [data-do^="tab:pin/"]'));
await at('edge=left');await p.click(await tab('data')+' .hit',{button:'right'});await wait(200);await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');await wait(200);s=await st();ok('keyboard pins '+s.pins,s.pins.includes('data'));
await p.click(await tab('journal')+' .hit');await wait(100);s=await st();ok('plain click still opens',s.sel==='journal');ok('errors '+errs,!errs.length);
console.log(e,n,'passed',bad.length,'failed');bad.forEach(x=>console.log('  FAIL',x));process.exitCode=bad.length?1:0;await b.close()})().catch(x=>{console.log(process.argv[2],x.message);process.exit(1)})
