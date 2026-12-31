const { Shortcuts } = ChromeUtils.importESModule("resource:///modules/sennit/Shortcuts.sys.mjs"); await wait(500);
is("still so after a restart", ["key_close", "sennit-key-panel"].map(id => Shortcuts.text(window, id)), ["", "Alt+Shift+S"]);
