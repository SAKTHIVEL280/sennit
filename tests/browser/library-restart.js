// Runs after library.js and a restart.
const bad = [];
const is = (what, got, want) => (window.sennitStep = what, JSON.stringify(got) == JSON.stringify(want) || bad.push(`${what}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`));
const L = gSennit.library.store;
is("tasks survive a restart", (await L.list("task", { state: "open" })).map(t => t.title), ["First window", "Mail Ines"]);
is("a note typed while quitting too", (await L.list("note")).some(n => n.text == "typed while quitting"), true);
is("and the file is well", L.problem, null);
return bad.length ? bad : "PASS";
