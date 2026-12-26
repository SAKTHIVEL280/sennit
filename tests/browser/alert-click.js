// TIM-02 and SPC-07: Windows starts Sennit again when an alert is clicked. The open window comes to the front with its list, and no second one opens.
await until("Spaces are ready", () => S.row);
const { AlertClick } = ChromeUtils.importESModule("resource:///modules/sennit/AlertClick.sys.mjs"), { Reminders } = ChromeUtils.importESModule("resource:///modules/sennit/Reminders.sys.mjs");
const L = gSennit.library.store, M = gSennit.missed, line = (state, ...args) => Cu.createCommandLine(args, null, state), { STATE_REMOTE_AUTO: AGAIN, STATE_INITIAL_LAUNCH: FIRST } = Ci.nsICommandLine;
const click = async one => { new AlertClick().handle(one); Cc["@mozilla.org/browser/final-clh;1"].getService(Ci.nsICommandLineHandler).handle(one); await wait(900); }, windows = () => [...Services.wm.getEnumerator("navigator:browser")].length;
await L.clear(); await layout({ edge: "top", address: "bar" }, 1280, 800); await L.add("task", { title: "Water the seedlings", remind: { at: `${new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)}T00:01`, zone: null, repeat: "", told: 0 } });
await until("it is due", () => Reminders.due.length == 1); M.toggle(false); await wait(200);
let one = line(AGAIN, "--notification-windowsTag", "sennit-r0123456789ab-x"); await click(one); is("one window, with the list open", [windows(), M.shown, one.length], [1, true, 0]); await picture("alert-click");
M.toggle(false); gSennit.focus.start({ text: "Write", what: "page", minutes: 0, sites: [] }); await click(line(AGAIN, "--notification-windowsTag", "sennit-r0123456789ab-x")); is("Focus stays quiet", [windows(), M.shown], [1, false]); gSennit.focus.end(); M.toggle(false);
one = line(FIRST, "--notification-windowsTag", "sennit-r0123456789ab-x"); new AlertClick().handle(one); is("a closed Sennit starts as always", [one.preventDefault, one.length], [false, 0]);
one = line(AGAIN, "--notification-windowsTag", "2734"); new AlertClick().handle(one); is("an alert of a website is left to Firefox", [one.preventDefault, one.length], [false, 2]);
one = line(AGAIN, "--new-window"); new AlertClick().handle(one); is("so is everything else", [one.preventDefault, one.length], [false, 1]);
await L.clear();
