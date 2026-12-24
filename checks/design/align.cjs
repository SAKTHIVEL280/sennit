// Finds things that miss each other by a hair: neighbors in a row whose centers or edges almost meet,
// neighbors in a column whose left edges almost meet, icons in one bar or column that leave its line,
// and colors that start beside their heading. See "Alignment" in docs/engineering/design-system.md.
const { URL, open } = require('./browser.cjs');
const [, , engine, only] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Runs in the page. A difference of 0.5 px or less cannot be seen, and one above 4 px reads as a choice.
const measure = () => {
  const near = (a, b) => Math.abs(a - b) > 0.5 && Math.abs(a - b) <= 4, out = new Set();
  const name = (e) => (e.dataset.k || e.className?.baseVal || e.className || e.tagName).toString().trim().replace(/\s+/g, '.').slice(0, 30);
  // Text is measured by its letters' line, everything else by its box.
  const box = (e) => {
    const s = getComputedStyle(e), drawn = s.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(s.borderTopWidth) > 0;
    if (drawn || !e.childNodes.length || e.closest('svg') || /INPUT|TEXTAREA|BUTTON|IMG/.test(e.tagName)) return e.getBoundingClientRect();
    const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect();
  };
  const hidden = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.visibility === 'hidden' || s.opacity === '0' || s.position === 'absolute' || s.position === 'fixed' || r.width < 2 || r.height < 2; };
  for (const parent of document.querySelectorAll('.win, .win *, .first, .first *')) {
    if (parent.closest('svg, .site')) continue;
    const kids = [...parent.children].filter((e) => !hidden(e)); if (kids.length < 2) continue;
    for (let i = 1; i < kids.length; i++) {
      const a = box(kids[i - 1]), b = box(kids[i]); if (!a.width || !b.width) continue;
      const pair = `${name(parent)}: ${name(kids[i - 1])} / ${name(kids[i])}`;
      const beside = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > Math.min(a.height, b.height) / 2;
      if (beside && (b.left >= a.right - 1 || a.left >= b.right - 1)) {
        const middle = (a.top + a.bottom - b.top - b.bottom) / 2;
        const met = [a.top - b.top, a.bottom - b.bottom, middle].some((d) => Math.abs(d) <= 0.5);
        if (!met && near(middle, 0)) out.add(`${pair} centers miss by ${middle.toFixed(1)}`);
      } else if (!beside && b.top >= a.bottom - 1) {
        const met = [a.left - b.left, a.right - b.right, (a.left + a.right - b.left - b.right) / 2].some((d) => Math.abs(d) <= 0.5);
        if (!met && near(a.left, b.left) && !/many/.test(pair)) out.add(`${pair} left edges miss by ${(a.left - b.left).toFixed(1)}`);
      }
    }
  }
  const shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.right > 0 && !e.closest('.site') && getComputedStyle(e).visibility !== 'hidden'; };
  const icons = (region) => [...region.querySelectorAll('svg')].filter(shown).map((e) => { const r = e.getBoundingClientRect(); return { n: name(e.closest('button') || e), x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 }; });
  // Every icon in a bar sits on one line.
  for (const bar of document.querySelectorAll('.strip.across, .nav, .strip>.head>div, .first>header')) {
    const all = icons(bar); for (const i of all) if (Math.abs(i.y - all[0].y) > 0.5) out.add(`${name(bar)}: ${i.n} is ${(i.y - all[0].y).toFixed(1)} off the line`);
  }
  // Icons above each other in the side column share a center.
  for (const strip of document.querySelectorAll('.win>.strip.side')) {
    const all = icons(strip).filter((i) => i.n !== 'spacemenu' && (!/^n\d+$/.test(i.n) || i.x < 60));
    for (const a of all) for (const b of all) if (b.y > a.y + 8 && near(a.x, b.x)) out.add(`side column: ${a.n} / ${b.n} centers miss by ${(a.x - b.x).toFixed(1)}`);
  }
  // With tabs on top, the first and last icons of the two bars share a center.
  const top = document.querySelector('.win>.strip.across'), nav = document.querySelector('.win>.tools .nav');
  if (top && nav && nav.getBoundingClientRect().top >= top.getBoundingClientRect().bottom - 1) { const a = icons(top), b = icons(nav); if (a.length && b.length) for (const end of [0, -1]) if (Math.abs(a.at(end).x - b.at(end).x) > 0.5) out.add(`bars: ${a.at(end).n} / ${b.at(end).n} centers miss by ${(a.at(end).x - b.at(end).x).toFixed(1)}`); }
  // The selected tab touches the toolbar.
  const tab = top?.querySelector('.tab.sel:not(.ess)'); if (tab && Math.abs(tab.getBoundingClientRect().bottom - top.getBoundingClientRect().bottom) > 0.5) out.add('selected tab does not touch the toolbar');
  // Swatches start on the edge of their heading. A round one has a clear border around its color.
  for (const e of document.querySelectorAll('.sheet .dots.many input:first-child, .sheet .own input, .sheet .slots button:first-child, .sheet .blends button:first-child')) {
    const edge = e.closest('fieldset').querySelector('legend').getBoundingClientRect().left, s = getComputedStyle(e), start = e.getBoundingClientRect().left + (e.checked ? 4 : parseFloat(s.borderLeftWidth));
    if (Math.abs(start - edge) > 0.5) out.add(`${name(e)} starts ${(start - edge).toFixed(1)} from its heading`);
  }
  // Every page starts at the same place.
  const page = document.querySelector('.win>.page')?.getBoundingClientRect(), first = document.querySelector('.home h3, .home time, .sheet h1')?.getBoundingClientRect();
  if (page && first && !document.querySelector('.first')) { const wide = page.width >= 680, gap = [first.left - page.left, first.top - page.top]; if (Math.abs(gap[0] - (wide ? 48 : 16)) > 0.5 || Math.abs(gap[1] - (wide ? 32 : 24)) > 0.5) out.add(`page starts at ${gap.map((v) => v.toFixed(1))}`); }
  return [...out];
};

open(engine).then(async (browser) => {
  const page = await browser.newPage(), found = new Map(); let looked = 0;
  for (const width of [500, 760, 1280, 1920]) for (const screen of ['window', 'home', 'space', 'first']) for (const layout of ['edge=left', 'edge=top', 'edge=one', 'edge=left&compact=true', 'edge=top&compact=true']) {
    const hash = `screen=${screen}&${layout}&theme=light`; if (only && !hash.includes(only)) continue;
    await page.setViewport({ width, height: width === 500 ? 500 : 800 });
    await page.goto('about:blank'); await page.goto(`${URL}#clock=2026-12-24T14:32&${hash}`); await wait(150);
    for (const fault of await page.evaluate(measure)) found.set(fault, [...(found.get(fault) || []), `${width} ${screen} ${layout}`]);
    looked++;
    if (process.env.PICTURES) await page.screenshot({ path: `${process.env.PICTURES}/${screen}-${layout.slice(5).replace('&compact=true', '-compact')}-${width}.png` });
  }
  console.log(`${engine} alignment: ${looked} screens, ${found.size} near misses`);
  for (const [fault, where] of found) console.log(`  FAIL ${fault} (${where.length}×, first at ${where[0]})`);
  process.exitCode = found.size ? 1 : 0;
  await browser.close();
}).catch((e) => { console.log(engine, e.message); process.exit(1); });
