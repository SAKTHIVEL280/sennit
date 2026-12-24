// Runs every check of the clickable designs, six at a time: node run.cjs [chromium|gecko]
const { execFile } = require('child_process'), path = require('path');
const parts = [
  ...['rows', 'home', 'looks', 'spaces', 'peek', 'one', 'seek', 'keys', 'fit', 'hover-left', 'hover-top'].map((g) => ['features.cjs', `^${g}`]),
  ...['^nothing', '^first launch$', '^first launch spills|^every', '^save|^close|^resume|^new|^layouts|^keyboard'].map((g) => ['walk.cjs', g]),
  ['drag.cjs'], ['popups.cjs'], ['align.cjs'],
];
const jobs = (process.argv[2] ? [process.argv[2]] : ['chromium', 'gecko']).flatMap((e) => parts.map(([file, ...rest]) => [file, e, ...rest]));
let failed = 0;
const next = () => new Promise((done) => {
  const job = jobs.shift(); if (!job) return done();
  execFile('node', job, { cwd: __dirname, timeout: 240000 }, (error, out, err) => {
    if (error) failed++;
    console.log(`${error ? 'FAIL' : 'PASS'} ${path.parse(job[0]).name}: ${(out + (error ? err : '')).trim() || 'no answer'}`);
    next().then(done);
  });
});
Promise.all(Array.from({ length: 6 }, next)).then(() => { console.log(failed ? `${failed} parts failed` : 'All parts passed'); process.exitCode = failed ? 1 : 0; });
