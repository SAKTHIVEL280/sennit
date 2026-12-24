// Clicks through every screen in Chromium and in Gecko (Zen, throwaway profile).
const { URL, open } = require('./browser.cjs');
const [, , engine, only] = process.argv, part = only && new RegExp(only);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function walk(name, browser) {
  const page = await browser.newPage(), errors = [], requests = [];
  await page.setViewport({ width: 1280, height: 800 });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => { if (!/^(file|data|about|blob):/.test(r.url())) requests.push(r.url()); });
  let passed = 0; const failed = [];
  const ok = (label, value) => { value ? passed++ : failed.push(label); };
  const at = async (hash) => { await page.goto('about:blank'); await page.goto(URL + '#clock=2026-12-24T14:32&' + hash); await wait(250); };
  const $ = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return e && !e.hidden && e.getClientRects().length ? e.innerText || e.value || 'yes' : ''; }, sel);
  const click = async (sel) => { const h = await page.$(sel); if (!h) throw new Error('missing ' + sel); await h.click(); await wait(380); };
  const focus = () => page.evaluate(() => document.activeElement.dataset.k || document.activeElement.name || document.activeElement.tagName);
  const step = async (label, fn) => { if (part && !part.test(label)) return; try { await fn(); } catch (e) { failed.push(label + ': ' + e.message.split('\n')[0]); } };

  await step('save and return', async () => {
    await at('screen=window&edge=left&theme=light');
    await click('.tools [data-k=pickup]'); ok('popover opens with focus', (await focus()) === 'step');
    await click('.save .main'); ok('empty next step is refused', await $('.save [aria-invalid=true]'));
    await page.keyboard.type('Read table 2 again'); await click('.save [name=also]'); await click('.save .main');
    ok('saved message', (await $('.msg')).includes('Saved'));
    ok('saving closes no tab', (await page.$$('.strip .kid')).length === 3);
    await click('.tools [data-k=home]'); ok('Home shows my words', (await $('.next h2')) === 'Read table 2 again');
    ok('Home has the address focused', (await focus()) === 'addr');
    ok('one filled button', (await page.$$('.page .btn.main')).length === 1);
    await page.keyboard.press('Escape'); await wait(200); ok('Escape returns to the page', await $('.site'));
  });
  await step('close to Home', async () => {
    await at('screen=window&edge=left&theme=light');
    for (let i = 0; i < 5; i++) { const x = (await $('.strip .tab.sel .x')) ; await click('.strip .tab.sel .x'); }
    ok('closing the last tab shows Home', await $('.home')); ok('count is empty', await page.evaluate(() => / 0 open tabs|no open tabs/i.test(document.querySelector('.sp.on').getAttribute('aria-label'))));
    await click('.msg [data-do=undo]'); ok('undo brings the tab back', await $('.site'));
    await click('.tools [data-k=menu]'); await click('.pop [data-do=reopen]'); ok('reopen restores another', (await page.$$('.strip .list .tab:not(.unloaded) .x')).length === 2);
  });
  await step('resume and done', async () => {
    await at('screen=home&edge=left&theme=light'); await click('[data-k=resume]');
    ok('both pages open', (await page.$$('.strip .list .x')).length === 2 && (await $('.site')).includes('Sample size'));
    await at('screen=home&edge=left&theme=light'); await click('[data-k=done]'); ok('done removes it', !(await $('.next')));
    await click('.msg [data-do=undo]'); ok('undo returns it', await $('.next'));
    await click('[data-task="0"]'); await click('[data-k=addtask]'); await page.keyboard.type('Buy flour\n'); await wait(200);
    ok('task added and field kept', (await page.$$('.task')).length === 4 && (await focus()) === 'addtask');
    await click('[data-k=edit]'); await click('[data-do="hide:3"]'); ok('card removed, tasks kept', (await $('.msg')).includes('Nothing in it was deleted') && await page.evaluate(() => D.tasks.length > 0));
    await click('[data-do="show:tasks"]'); ok('tasks still there', (await page.$$('.task')).length === 4);
  });
  await step('new Space', async () => {
    await at('screen=window&edge=left&theme=light'); await click('[data-k=newspace]'); ok('name focused', (await focus()) === 'sname');
    await click('[data-k=create]'); ok('missing name explained', (await $('#sname-bad')).includes('name'));
    await page.type('#sname', 'Garden plan'); ok('column previews the name', (await $('.spname')).includes('Garden plan') && await $('.sp.on[disabled]')); ok('error clears', !(await $('#sname-bad')));
    await click('[data-k=icons]'); await page.keyboard.type('potted'); await wait(150); ok('icon found by tag', await $('.pop [data-do="icon:plant-2"]'));
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await wait(300); ok('icon by keyboard', (await focus()) === 'icons');
    await click('[data-k="color-leaf"]'); await click('[data-k="cid-new"]'); await click('[data-k=create]'); ok('container name required', await $('#cname-bad'));
    await page.type('#cname', 'Allotment'); await click('[data-k=create]');
    ok('Space created and joined to Home', (await $('.spname')).includes('Garden plan') && (await $('.home'))); ok('address shows its logins', (await $('.box')).includes('Allotment'));
  });
  await step('layouts keep the page', async () => {
    await at('screen=window&edge=left&theme=light'); await page.evaluate(() => { document.querySelector('.site').dataset.same = 1; });
    for (const s of ['edge:top', 'compact:true', 'edge:left', 'compact:false', 'theme:dark']) { await click(`.bench [data-set="${s}"]`); ok('page not rebuilt after ' + s, await page.evaluate(() => document.querySelector('.site').dataset.same)); }
    ok('dark tokens on', (await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--sennit-color-surface').trim())) === '#242928');
    await click('.tools [data-k=menu]'); await click('.pop [data-do="customize:window"]'); await click('.panel label:has([data-k=set-hide-icons])'); await click('[data-k=shutpanel]'); await click('[data-k=slide-out]'); ok('rail expands', await $('.slid')); await page.keyboard.press('Escape'); await wait(250);
    ok('Escape closes it and returns focus', !(await $('.slid')) && (await focus()) === 'slide-out');
  });
  await step('first launch', async () => {
    const small = () => page.evaluate(() => !!document.querySelector('.small-win .win') && document.querySelector('.win').inert), next = () => click('[data-k=next]');
    await at('screen=first&edge=top&theme=light'); ok('setup is its own window', (await $('.first')) && (await small()));
    await click('[data-k="edge-left"]'); ok('choice changes the small browser', await $('.small-win .strip.side'));
    await next(); ok('heading gets focus', (await focus()) === 'ask'); await click('[data-k="keep-both"]'); ok('hiding shows in the small browser', await page.evaluate(() => win.dataset.tabs === 'hover' && win.dataset.bar === 'hover')); await click('[data-k="keep-"]'); await click('[data-k=marks]'); ok('bookmarks bar shows', await $('.small-win .marks')); await next(); await click('[data-k="paint-leaf"]'); ok('color shows', await page.evaluate(() => win.hasAttribute('data-tint') && cur().color === 'leaf')); await click('[data-k="shade-dark"]'); ok('dark for this Space', await page.evaluate(() => document.documentElement.style.colorScheme === 'dark')); await click('[data-k="shade-"]'); await next(); await click('[data-k="from-edge"]'); ok('asks what to copy', (await $('.copy')).includes('Bookmarks'));
    await next(); await click('[data-k="daily:mail"]'); await click('[data-k="daily:chords"]'); ok('sites become Essentials', (await page.$$('.small-win .essentials .tab')).length === 2);
    await click('[data-k="daily:mail"]'); ok('a second click removes one', (await page.$$('.small-win .essentials .tab')).length === 1);
    await click('[data-k=add]'); ok('empty address explained', await $('#other-bad')); await page.type('#other', 'not an address'); await click('[data-k=add]'); ok('bad address explained', await $('#other-bad'));
    await page.evaluate(() => (document.querySelector('#other').value = '')); await page.type('#other', 'https://Garden.example/beds'); await page.keyboard.press('Enter'); await wait(150); ok('own site added', (await $('.daily')).includes('garden.example') && (await page.$$('.small-win .essentials .tab')).length === 2);
    await next(); ok('no blocker unless chosen', !(await page.$('.tools [aria-label="uBlock Origin"]'))); await click('[data-k="ads-yes"]'); ok('shield appears', await $('.small-win [aria-label="uBlock Origin"]'));
    await next(); await click('[data-k="search-DuckDuckGo"]'); await next(); await click('[data-k="link-shift"]'); ok('link choice kept', await page.evaluate(() => D.set.link === 'shift')); await next(); await click('[data-k="main-yes"]'); await click('[data-k=prev]'); await click('[data-k=prev]'); ok('Back keeps the answer', await page.evaluate(() => document.querySelector('[data-k="search-DuckDuckGo"]').checked)); await next(); await next(); ok('and the next one', await page.evaluate(() => document.querySelector('[data-k="main-yes"]').checked));
    await next(); await page.type('[data-k=todo]', 'Find a train'); ok('task shows on Home', (await $('.small-win .task')) === 'Find a train'); await next(); await wait(300);
    ok('browser starts', !(await $('.first')) && !(await small()) && (await $('.home')) && (await $('.task')).includes('Find a train')); ok('browser fills the window', await page.evaluate(() => Math.abs(document.querySelector('.win').getBoundingClientRect().width - innerWidth) < 2));
    ok('says what happens next', /bookmarks and history from Microsoft Edge.*confirm/.test(await $('.msg'))); ok('address ready', (await focus()) === 'addr' && (await page.evaluate(() => document.querySelector('.addr input').placeholder)).includes('DuckDuckGo'));
    await at('screen=first&edge=top&theme=light'); await click('[data-k=skip]'); await wait(300); ok('skip: tabs on top, nothing added', (await $('.strip.across')) && !(await $('.tools [aria-label="uBlock Origin"]')) && !(await $('.first')) && !(await $('.msg')));
    await at('screen=first&edge=top&theme=light'); await click('[data-k="edge-left"]'); await next(); await click('[data-k=skip]'); await wait(300); ok('skipping the rest keeps answers', await $('.strip.side'));
    await at('screen=first&edge=top&theme=light'); await page.focus('[data-k="edge-top"]'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await wait(100); for (let i = 0; i < 10; i++) { await page.focus('[data-k=next]'); await page.keyboard.press('Enter'); await wait(60); } ok('by keyboard alone', (await $('.strip.side')) && !(await $('.first')));
    await at('screen=window&edge=left&theme=light'); await click('.tools [data-k=menu]'); await click('.pop [data-do=again]'); ok('setup opens again from the menu', await $('.first')); await click('[data-k=skip]'); await wait(300); ok('and changes nothing', (await $('.strip.side')) && (await page.$$('.strip .kid')).length === 3 && (await page.$$('.essentials .tab')).length === 3);
  });
  await step('first launch spills', async () => {
    await at('screen=first&edge=top'); for (const [w, h] of [[500, 500], [640, 400], [900, 700], [1000, 700], [1280, 800], [1920, 1080]]) { await page.setViewport({ width: w, height: h }); await wait(60);
      for (let n = 1; n <= 10; n++) { const r = await page.evaluate((n) => { setup.step = n; setup.from = 'edge'; render({ keepPage: true }); const f = document.querySelector('.first'), out = []; if (document.querySelector('.desk').scrollWidth > document.querySelector('.desk').clientWidth) out.push('desk scrolls sideways'); if (f.scrollWidth > f.clientWidth) out.push('window clips'); const b = document.querySelector('[data-k=next]'); b.scrollIntoView(); const q = b.getBoundingClientRect(); if (q.bottom > innerHeight || q.top < 0) out.push('Continue unreachable'); for (const c of document.querySelectorAll('.q button,.q input')) if (!(c.getAttribute('aria-label') || c.innerText || c.labels?.[0]?.innerText || '').trim()) out.push('no name ' + c.outerHTML.slice(0, 50)); const s = document.querySelector('.stage'); if (s.offsetWidth && s.getBoundingClientRect().bottom > f.getBoundingClientRect().bottom + 1) out.push('preview cut'); return out; }, n); ok(`setup ${w}x${h} question ${n}: ${r}`, !r.length); } }
    await page.setViewport({ width: 1280, height: 800 });
  });
  await step('keyboard and search', async () => {
    await at('screen=window&edge=left&theme=light&data=many'); ok('selected tab visible among 100', await page.evaluate(() => { const s = document.querySelector('.list .sel').getBoundingClientRect(), n = document.querySelector('.newtab').getBoundingClientRect(); return s.bottom <= n.top + 1; }));
    await click('.strip [data-k=find]'); await page.keyboard.type('chalk pit: rain'); await wait(150); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await wait(250); ok('found by search', (await $('.site h1')).startsWith('Chalk pit: rain'));
    const before = await focus(); await page.keyboard.press('ArrowDown'); ok('arrows move between tabs', (await focus()) !== before);
    await page.keyboard.press('Delete'); await wait(150); ok('Delete closes', (await $('.msg')).startsWith('Closed'));
  });
  await step('every focus stop has a ring', async () => {
    for (const h of ['screen=window&edge=top&theme=light', 'screen=space&edge=left&theme=dark', 'screen=home&edge=left&theme=light', 'screen=first&edge=top&theme=light']) {
      await at(h); await page.focus('.bench button'); const bad = new Set(); for (let i = 0; i < 45; i++) { await page.keyboard.press('Tab'); const r = await page.evaluate(() => { const e = document.activeElement; if (e === document.body || !document.hasFocus()) return ''; const seen = (x) => { const s = getComputedStyle(x); return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 1 && !/, 0\)$|transparent/.test(s.outlineColor); }; return seen(e) || (e.closest('.addr') && seen(e.closest('.addr'))) ? '' : e.outerHTML.slice(0, 60); }); if (r) bad.add(r); } ok('focus ring: ' + [...bad].join(' | '), !bad.size);
    }
  });
  await step('nothing spills or is unnamed', async () => {
    await at('screen=window');
    for (const w of [500, 640, 760, 960, 1280, 1920]) for (const s of ['window', 'home', 'space']) for (const l of ['edge=left', 'edge=top', 'edge=left&compact=true&hide=icons', 'edge=top&compact=true&hide=icons', 'edge=one']) for (const d of ['worst', 'none']) {
      if (w !== page.viewport().width) await page.setViewport({ width: w, height: 700 });
      await page.evaluate((h) => { for (const [k, v] of new URLSearchParams(h)) S[k] = k === 'compact' ? v === 'true' : v; load(); }, `screen=${s}&compact=false&${l}&data=${d}&theme=light`);
      const r = await page.evaluate(() => { const W = document.querySelector('.win').getBoundingClientRect(), out = []; const pg = document.querySelector('.page'); if (pg.scrollWidth > pg.clientWidth) out.push('page scrolls sideways'); const wb = document.querySelector('.wb').getBoundingClientRect(); if (wb.right > W.right + 1) out.push('window buttons cut'); if (document.querySelector('.addr').offsetWidth < 150) out.push('address ' + document.querySelector('.addr').offsetWidth); for (const b of document.querySelectorAll('.win button,.win input,.win textarea')) { if (!b.getClientRects().length) continue; const n = (b.getAttribute('aria-label') || b.innerText || (b.labels && b.labels[0]?.innerText) || '').trim(); if (!n) out.push('no name ' + b.outerHTML.slice(0, 50)); const q = b.getBoundingClientRect(); if (q.width < 23.5 && b.type !== 'checkbox' && b.type !== 'radio') out.push('narrow target ' + n); } return [...new Set(out)]; });
      ok(`${w} ${s} ${l} ${d}: ${r.join(', ')}`, !r.length);
    }
  });
  ok('no script errors: ' + errors.join(' / '), !errors.length); ok('no network: ' + requests.join(' '), !requests.length);
  console.log(`${name}: ${passed} passed, ${failed.length} failed`); failed.forEach((f) => console.log('  FAIL ' + f)); process.exitCode = failed.length ? 1 : 0;
}

open(engine).then(async (b) => { await walk(engine + ' ' + (await b.version()), b); await b.close(); }).catch((e) => { console.log(engine, e.message); process.exit(1); });
