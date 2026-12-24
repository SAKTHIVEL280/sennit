// Saves without a pause until the runner kills the browser. library-kill-after.js looks at what is left.
const L = gSennit.library.store;
await L.add("task", { title: "kept" });
(async () => { for (let i = 0; ; i++) await L.add("task", { title: `task ${i}` }, { operation: `op-${i}` }); })();
await new Promise(r => setTimeout(r, 1500));
return (await L.list("task")).length > 20 ? "saving" : "too slow to say anything";
