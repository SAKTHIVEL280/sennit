#!/usr/bin/env python3
"""docs/engineering/leaks.md: does Sennit keep closed windows in memory? Opens nine, uses each a little and closes it.

  python3 tests/released.py

The browser runs the script by itself at its start (AutoConfig), because Firefox's test interface holds every window it has seen. The same script found all nine still there in plain Firefox
153.9.0esr on 31 December 2026, so it does count them."""
import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent / 'browser'))
import run  # noqa: E402

ALONE = {'network.proxy.type': 1, 'network.proxy.http': '127.0.0.1', 'network.proxy.http_port': 9, 'network.proxy.ssl': '127.0.0.1', 'network.proxy.ssl_port': 9}
SCRIPT = '''// The first line of such a file is not read.
const { setTimeout } = ChromeUtils.importESModule("resource://gre/modules/Timer.sys.mjs"), wait = t => new Promise(r => setTimeout(r, t));
const mgr = Cc["@mozilla.org/memory-reporter-manager;1"].getService(Ci.nsIMemoryReporterManager);
const use = async first => {
  const w = first.OpenBrowserWindow(); while (!w.gBrowserInit?.delayedStartupFinished) await wait(100); await wait(1500);
  if (w.gSennit) { w.gSennit.home.edit(true); await wait(300); w.gSennit.home.edit(false); w.gSennit.bookmarks.files(); await wait(300); w.gSennit.spaces.closeForm(); }
  w.BrowserCommands.openTab(); await wait(500); w.close(); await wait(500);
};
const all = async () => {
  await wait(4000); for (let i = 0; i < 9; i++) await use(Services.wm.getMostRecentWindow("navigator:browser"));
  for (let i = 0; i < 3; i++) { await new Promise(r => mgr.minimizeMemoryUsage(r)); await wait(2500); }
  let held = 0; await new Promise(r => mgr.getReports((process, path) => { held += /detached\\/window\\(chrome:.*browser\\.xhtml\\)\\/dom\\/element-nodes$/.test(path); }, null, r, null, false)); return held;
};
const started = () => { Services.obs.removeObserver(started, "browser-delayed-startup-finished"); all().catch(String).then(said => Services.wm.getMostRecentWindow("navigator:browser").IOUtils.writeUTF8("ANSWER", `${said}`)); };
Services.obs.addObserver(started, "browser-delayed-startup-finished");
'''


def held(folder, settings, work):
    """Of nine, or the words of an error."""
    profile, home, answer = work / 'profile', work / 'home', work / 'answer'
    profile.mkdir(parents=True), home.mkdir()
    run.write_settings(profile, settings | run.SETTINGS | ALONE)
    (folder / 'defaults/pref/released.js').write_text('pref("general.config.filename", "released.cfg");\npref("general.config.obscure_value", 0);\npref("general.config.sandbox_enabled", false);\n')
    (folder / 'released.cfg').write_text(SCRIPT.replace('ANSWER', str(answer)))
    environment = {name: value for name, value in os.environ.items() if not name.startswith('XDG_')} | {'HOME': str(home)}
    with (work / 'log').open('w') as log:
        browser = subprocess.Popen([folder / 'firefox', '--headless', '--no-remote', '--profile', profile], stdout=log, stderr=log, env=environment)
        try:
            end = time.monotonic() + 120
            while not (answer.exists() and answer.read_text()) and time.monotonic() < end:
                time.sleep(.5)
            return answer.read_text() if answer.exists() else (work / 'log').read_text()[-600:]
        finally:
            browser.kill(), browser.wait()


def main():
    plain = run.unpack()
    with tempfile.TemporaryDirectory(dir=run.engine, prefix='trial-') as folder:
        work = Path(folder)
        run.put_together(plain, work)
        said = held(work / 'firefox', run.shipped(), work / 'ours')
    print(f'Of nine closed windows Sennit holds {said}')
    sys.exit(said != '0')


if __name__ == '__main__':
    main()
