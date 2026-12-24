// Saves without a pause until the browser is killed, as by a power cut. library-kill.after.js looks at what is left.
const { ctypes } = ChromeUtils.importESModule("resource://gre/modules/ctypes.sys.mjs");
const L = gSennit.library.store;
await L.add("task", { title: "kept" });
(async () => { for (let i = 0; ; i++) await L.add("task", { title: `task ${i}` }, { operation: `op-${i}` }); })();
await wait(1500);
is("enough was saved to say anything", (await L.list("task")).length > 20, true);
const libc = ctypes.open("libc.so.6");
const [getpid, kill] = [libc.declare("getpid", ctypes.default_abi, ctypes.int), libc.declare("kill", ctypes.default_abi, ctypes.int, ctypes.int, ctypes.int)];
// The runner quits next. This comes before the Library hears of it, so it is still saving.
Services.obs.addObserver(() => kill(getpid(), 9), "profile-change-teardown");
