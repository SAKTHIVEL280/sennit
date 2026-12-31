/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Bringing bookmarks, history and passwords from another browser on this computer (DLY-01).
 *
 *   const all = await OtherBrowsers.list();          // one for each profile that has something to copy
 *   const found = await all[0].look();               // what is there, and what will stay behind and why. Changes nothing.
 *   const { came, left, undo } = await found.copy(["bookmarks", "history"]);
 *
 * Firefox's own code finds the browsers and copies history and passwords. It leaves things out without a word, so this
 * counts them. Bookmarks go through BookmarkFiles, which knows what is there already and can take them back.
 *
 * The other browser's files are only read: Firefox opens its databases read-only and without a lock.
 */

import { BookmarkFiles } from "./BookmarkFiles.sys.mjs";

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  ChromeProfileMigrator: "resource:///modules/ChromeProfileMigrator.sys.mjs",
  LoginCSVImport: "resource://gre/modules/LoginCSVImport.sys.mjs",
  MigrationUtils: "resource:///modules/MigrationUtils.sys.mjs",
});

const KINDS = ["bookmarks", "history", "passwords"];
const bitOf = kind => lazy.MigrationUtils.resourceTypes[kind.toUpperCase()];
const isWeb = url => /^https?:\/\//i.test(url);
const hostOf = url => URL.parse(url)?.host || url;

/** Chrome counts microseconds since 1601. */
const chromeTime = date => (date + 11644473600000) * 1000;

const rows = async (path, query) => ((await IOUtils.exists(path)) ? lazy.MigrationUtils.getRowsFromDBWithoutLocks(path, "other browser", query) : []);

/** How Chrome and its relatives write their bookmarks. */
const bookmarkTree = async folder => {
  const path = PathUtils.join(folder, "Bookmarks");
  if (!(await IOUtils.exists(path))) {
    return null;
  }
  const { roots } = await IOUtils.readJSON(path);
  const walk = nodes =>
    (Array.isArray(nodes) ? nodes : []).map(({ type, name, url, date_added, children }) =>
      type == "folder" ? { title: name, children: walk(children) } : { title: name, url, added: Math.round(Number(date_added) / 1000 - 11644473600000) }
    );
  return { toolbar: walk(roots?.bookmark_bar?.children), menu: [], other: [...walk(roots?.other?.children), ...walk(roots?.synced?.children)] };
};

/** The names of its extensions. A name can stand in a file of its own for each language (Chrome's i18n format). */
const extensionsOf = async folder => {
  const names = [];
  for (const path of await IOUtils.getChildren(PathUtils.join(folder, "Extensions"), { ignoreAbsent: true })) {
    try {
      const version = (await IOUtils.getChildren(path)).sort().at(-1);
      const { name, default_locale: language } = await IOUtils.readJSON(PathUtils.join(version, "manifest.json"));
      const key = /^__MSG_(.+)__$/.exec(name)?.[1].toLowerCase();
      const words = key && (await IOUtils.readJSON(PathUtils.join(version, "_locales", language, "messages.json")));
      names.push(key ? Object.entries(words).find(([id]) => id.toLowerCase() == key)[1].message : name);
    } catch (error) {
      console.error(error); // A folder that is no extension
    }
  }
  return names.filter(name => typeof name == "string").map(name => name.slice(0, 100)).sort((a, b) => a.localeCompare(b));
};

/** What Chrome and its relatives have. Firefox's code skips the same things, but says nothing. */
const lookInto = async folder => {
  const at = name => PathUtils.join(folder, name);
  const { MigrationUtils } = lazy;
  const [tree, extensions, pages, logins, account, cards] = await Promise.all([
    bookmarkTree(folder),
    extensionsOf(folder),
    rows(
      at("History"),
      `SELECT COUNT(*) AS every, SUM(last_visit_time > ${chromeTime(Date.now() - MigrationUtils.HISTORY_MAX_AGE_IN_MILLISECONDS)}) AS recent FROM urls WHERE hidden = 0`
    ),
    rows(at("Login Data"), "SELECT origin_url, username_value, blacklisted_by_user AS never, substr(password_value, 1, 3) AS lock FROM logins"),
    rows(at("Login Data For Account"), "SELECT origin_url FROM logins WHERE blacklisted_by_user = 0").catch(() => []),
    rows(at("Web Data"), "SELECT COUNT(*) AS n FROM credit_cards").catch(() => []),
  ]);
  const most = Services.prefs.getIntPref("browser.migrate.chrome.history.limit", 0) || Infinity;
  const number = (list, name) => Number(list[0]?.getResultByName(name) ?? 0);
  const recent = Math.min(number(pages, "recent"), most);
  const text = value => (typeof value == "string" ? value : String.fromCharCode(...(value ?? [])));
  const all = logins.map(row => ({ url: row.getResultByName("origin_url"), name: row.getResultByName("username_value"), never: !!row.getResultByName("never"), lock: text(row.getResultByName("lock")) }));
  const kept = all.filter(login => !login.never);
  return {
    plan: tree && (await BookmarkFiles.plan(tree)),
    history: { count: recent, older: number(pages, "every") - recent },
    // Since version 127 Chrome locks passwords so that no other program can read them. They begin with "v20".
    passwords: { list: kept.filter(login => isWeb(login.url) && login.lock != "v20"), locked: kept.filter(login => login.lock == "v20"), apps: kept.filter(login => !isWeb(login.url)), never: all.length - kept.length, account: account.map(row => ({ url: row.getResultByName("origin_url") })) },
    extensions,
    cards: number(cards, "n"),
  };
};

const named = (list, name) => ({ count: list.length, names: [...new Set(list.map(name))].slice(0, 200) });

/** @returns {{ kind: string, count: number, why: string, names: string[] }[]} what does not come along */
const leftBehind = ({ plan, history, passwords, extensions, cards }) =>
  [
    { kind: "bookmarks", why: "scheme", ...named(plan?.left ?? [], ({ title, url }) => title || url) },
    { kind: "history", why: "old", count: history.older, names: [] },
    { kind: "passwords", why: "locked", ...named(passwords.locked, ({ url }) => hostOf(url)) },
    { kind: "passwords", why: "account", ...named(passwords.account, ({ url }) => hostOf(url)) }, // Firefox's code does not look into that file.
    { kind: "passwords", why: "scheme", ...named(passwords.apps, ({ url }) => hostOf(url)) },
    { kind: "passwords", why: "never", count: passwords.never, names: [] },
    { kind: "extensions", why: "", ...named(extensions, name => name) },
    { kind: "cards", why: "", count: cards, names: [] },
  ].filter(({ count }) => count > 0);

/** One profile of one browser */
class Source {
  #migrator;
  #profile;

  constructor(name, migrator, profile) {
    this.name = name;
    this.#migrator = migrator;
    this.#profile = profile;
  }

  /** @returns {Promise<string[]>} the kinds it has */
  async offers() {
    const has = await this.#migrator.getMigrateData(this.#profile);
    return KINDS.filter(kind => has & bitOf(kind));
  }

  /** The folder of Chrome or a relative, or null. Of another browser only the kinds are known. */
  async #folder() {
    const { MigrationUtils } = lazy;
    if (!(this.#migrator instanceof lazy.ChromeProfileMigrator) || this.#migrator.constructor.key == "chromium-360se" || MigrationUtils.IS_LINUX_SNAP_PACKAGE) {
      return null;
    }
    const path = await this.#migrator._getChromeUserDataPathIfExists();
    return this.#profile ? PathUtils.join(path, this.#profile.id) : path;
  }

  async look() {
    const folder = await this.#folder();
    const has = await this.offers();
    const inside = folder && (await lookInto(folder));
    const counts = inside && { bookmarks: inside.plan?.fresh ?? 0, history: inside.history.count, passwords: inside.passwords.list.length };
    return {
      /** Kind: how many would come, or null when that is not known before. */
      kinds: Object.fromEntries(has.map(kind => [kind, counts ? counts[kind] : null]).filter(([, count]) => count !== 0)),
      there: inside?.plan?.there ?? 0,
      left: inside ? leftBehind(inside) : [],
      copy: kinds => this.#copy(kinds, inside),
    };
  }

  async #copy(kinds, inside) {
    const came = {};
    const failed = [];
    let undo = null;
    const rest = kinds.filter(kind => kind != "bookmarks" || !inside);
    if (kinds.includes("bookmarks") && inside) {
      try {
        ({ undo } = await inside.plan.apply());
        came.bookmarks = inside.plan.fresh;
      } catch (error) {
        console.error(error);
        failed.push("bookmarks");
      }
    }
    if (rest.length) {
      failed.push(...(await this.#migrate(rest)));
      const { history, bookmarks } = lazy.MigrationUtils._importQuantities; // Of this copy alone
      Object.assign(came, rest.includes("history") && { history }, rest.includes("bookmarks") && { bookmarks });
    }
    const left = inside ? leftBehind(inside).filter(({ kind }) => kinds.includes(kind) || !KINDS.includes(kind)) : [];
    if (rest.includes("passwords")) {
      const here = new Set((await Services.logins.getAllLogins()).map(login => `${hostOf(login.origin)} ${login.username}`));
      const wanted = inside?.passwords.list ?? [];
      const lost = wanted.filter(({ url, name }) => !here.has(`${hostOf(url)} ${name}`)); // Firefox reports success also when it could read none.
      came.passwords = inside ? wanted.length - lost.length : lazy.MigrationUtils._importQuantities.logins;
      lost.length && left.push({ kind: "passwords", why: "unread", ...named(lost, ({ url }) => hostOf(url)) });
    }
    return { came, failed, left, undo };
  }

  /** @returns {Promise<string[]>} the kinds that did not work */
  #migrate(kinds) {
    return new Promise((done, fail) => {
      const open = new Set(kinds);
      const failed = [];
      const heard = (type, isGood) => {
        const kind = kinds.find(one => bitOf(one) == type);
        isGood || failed.push(kind);
        open.delete(kind) && !open.size && done(failed);
      };
      this.#migrator.migrate(kinds.reduce((sum, kind) => sum | bitOf(kind), 0), false, this.#profile, heard).catch(fail);
    });
  }
}

export const OtherBrowsers = {
  /** Every profile of every browser here that has something to copy */
  async list() {
    const { MigrationUtils } = lazy;
    const names = new Localization(["branding/brand.ftl", "browser/migrationWizard.ftl"]);
    const found = await Promise.all(
      MigrationUtils.availableMigratorKeys.map(async key => {
        const migrator = await MigrationUtils.getMigrator(key);
        if (!migrator?.enabled || migrator.startupOnlyMigrator) {
          return [];
        }
        const name = await names.formatValue(migrator.constructor.displayNameL10nID);
        const profiles = (await migrator.getSourceProfiles()) ?? [null];
        return profiles.map(profile => new Source(profiles.length > 1 ? `${name}, ${profile.name}` : name, migrator, profile));
      })
    );
    return found.flat();
  },

  /**
   * Passwords from a file that another browser or a password manager wrote. Firefox reads it.
   *
   * @returns {Promise<{ added: number, changed: number, same: number, left: number }>}
   */
  async passwordFile(path) {
    const report = await lazy.LoginCSVImport.importFromCSV(path);
    const of = result => report.filter(row => row.result == result).length;
    const [added, changed, same] = [of("added"), of("modified"), of("no_change")];
    return { added, changed, same, left: report.length - added - changed - same };
  },
};
