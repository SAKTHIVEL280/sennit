/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * The Library's database. Only Library.sys.mjs and the reminders use it.
 *
 *   const file = new LibraryFile(folder);         // opens library.sqlite at the first call
 *   await file.read("SELECT * FROM records WHERE id = ?", [id])         // rows
 *   await file.write(async db => { await db.execute(...); return x; })  // one transaction
 *   await file.forget(work);                      // like write, and renews the copy at once. With { all: true }
 *                                                 // files that were set aside are deleted too
 *   await file.close();                           // renews the copy first
 *
 * `write` puts all of its work on the disk, or nothing and throws NotSaved. A failed opening is tried again
 * at the next call. `problem` is null, or tells what happened to the file: "restored", "damaged" or "newer",
 * as Library.sys.mjs explains.
 *
 * Beside the database stands library-copy.sqlite. It is renewed when Sennit quits, at the start after a
 * crash, and with the first change after an hour. A damaged library is set aside under another name, never
 * deleted, and the copy takes its place.
 */

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  Sqlite: "resource://gre/modules/Sqlite.sys.mjs",
});

/** The change is not on the disk. */
export class NotSaved extends Error {
  name = "NotSaved";
}

// Every step brings the file to the next version, in one transaction with its version number.
const VERSIONS = [
  [
    `CREATE TABLE profile (one INTEGER PRIMARY KEY CHECK (one = 1), lifetime TEXT NOT NULL)`,
    `CREATE TABLE records (
       id TEXT PRIMARY KEY, kind TEXT NOT NULL, revision INTEGER NOT NULL, state TEXT NOT NULL,
       position REAL NOT NULL, created INTEGER NOT NULL, changed INTEGER NOT NULL, fields TEXT NOT NULL)`,
    `CREATE INDEX records_in_order ON records (kind, position)`,
    // One row for each finished request, so the same one sent twice makes one record.
    `CREATE TABLE receipts (operation TEXT PRIMARY KEY, record TEXT NOT NULL, print TEXT)`,
    `CREATE TABLE alerts (
       token TEXT PRIMARY KEY, record TEXT NOT NULL REFERENCES records (id) ON DELETE CASCADE,
       revision INTEGER NOT NULL, due INTEGER NOT NULL)`,
    `CREATE INDEX alerts_by_record ON alerts (record)`,
    // Records that no longer make sense, exactly as they were found.
    `CREATE TABLE set_aside (id TEXT, kind TEXT, fields BLOB, found INTEGER NOT NULL)`,
  ],
];

// Only this proves damage. Any other error can pass, and then the library is still the best one there is.
const isDamage = error => error.result == Cr.NS_ERROR_FILE_CORRUPTED;
/** SQLite takes a file of 0 bytes for a new database, so such a file counts as missing. A power cut can leave one. */
const isEmpty = path => IOUtils.stat(path).then(({ size }) => !size, () => true);
const newLifetime = () => Services.uuid.generateUUID().toString().slice(1, -1);

export class LibraryFile {
  problem = null;
  #folder;
  #copyAfter;
  #path;
  #copy;
  #fresh;
  #opened = null;
  #copied = 0;
  #changedSinceCopy = false;
  #turn = Promise.resolve();

  constructor(folder, { copyAfter = 60 * 60 * 1000 } = {}) {
    this.#copyAfter = copyAfter;
    this.#folder = folder;
    this.#path = PathUtils.join(folder, "library.sqlite");
    this.#copy = PathUtils.join(folder, "library-copy.sqlite");
    this.#fresh = PathUtils.join(folder, "library-fresh.sqlite");
  }

  async read(sql, values) {
    const db = await this.#open();
    try {
      return await db.execute(sql, values);
    } catch (error) {
      throw new NotSaved("The Library cannot be read", { cause: error });
    }
  }

  async write(work) {
    const db = await this.#open();
    let result;
    try {
      result = await this.#inTurn(async () => {
        const value = await db.executeTransaction(() => work(db));
        this.#changedSinceCopy = true;
        return value;
      });
    } catch (error) {
      throw new NotSaved("The change was not saved", { cause: error });
    }
    if (Date.now() - this.#copied >= this.#copyAfter) {
      await this.#renewCopy(db);
    }
    return result;
  }

  async forget(work, { all = false } = {}) {
    const db = await this.#open();
    const result = await this.write(work);
    if (!(await this.#renewCopy(db))) {
      throw new NotSaved("The copy still holds what was cleared");
    }
    if (all) {
      for (const path of await IOUtils.getChildren(this.#folder)) {
        if (/^library-.*damaged-\d+\.sqlite$/.test(PathUtils.filename(path))) {
          await IOUtils.remove(path);
        }
      }
      this.problem = null;
    }
    return result;
  }

  async close() {
    const db = await this.#opened?.catch(() => null);
    if (db) {
      if (this.#changedSinceCopy) {
        await this.#renewCopy(db);
      }
      await db.close();
    }
  }

  #open() {
    this.#opened ??= this.#start().catch(error => {
      this.#opened = null;
      throw error instanceof NotSaved ? error : new NotSaved("The Library cannot be opened", { cause: error });
    });
    return this.#opened;
  }

  async #start() {
    await IOUtils.makeDirectory(this.#folder);
    // A stop in the middle of a recovery leaves no library, but always leaves its copy.
    if (await isEmpty(this.#path)) {
      await this.#takeCopy();
    }
    let db;
    try {
      db = await this.#connect(this.#path);
    } catch (error) {
      if (!isDamage(error)) {
        throw error;
      }
      await this.#setAside(this.#path);
      this.problem = "damaged";
      await this.#takeCopy();
      db = await this.#connect(this.#path);
    }
    // After a crash the copy can be older than the library, and could still hold what was deleted.
    const [library, copy] = await Promise.all([
      IOUtils.stat(this.#path),
      IOUtils.stat(this.#copy).catch(() => ({ lastModified: 0 })),
    ]);
    this.#copied = copy.lastModified;
    if (copy.lastModified < library.lastModified) {
      await this.#renewCopy(db);
    }
    return db;
  }

  async #connect(path) {
    const db = await lazy.Sqlite.openConnection({ path, defaultTransactionType: "IMMEDIATE" });
    try {
      const version = (await db.execute("PRAGMA user_version"))[0].getResultByIndex(0);
      if (version > VERSIONS.length) {
        this.problem = "newer";
        throw new NotSaved("A newer Sennit wrote this Library");
      }
      const check = (await db.execute("PRAGMA quick_check(1)"))[0].getResultByIndex(0);
      if (check != "ok") {
        throw new Components.Exception("The Library is damaged", Cr.NS_ERROR_FILE_CORRUPTED);
      }
      await db.execute("PRAGMA foreign_keys = ON");
      await db.execute("PRAGMA synchronous = FULL");
      if (version < VERSIONS.length) {
        await db.executeTransaction(async () => {
          for (const statement of VERSIONS.slice(version).flat()) {
            await db.execute(statement);
          }
          await db.execute("INSERT OR IGNORE INTO profile VALUES (1, ?)", [newLifetime()]);
          await db.execute(`PRAGMA user_version = ${VERSIONS.length}`);
        });
      }
      return db;
    } catch (error) {
      await db.close();
      throw error;
    }
  }

  /** Puts the copy in place, if there is one. Alerts armed before it was made must never reach its records. */
  async #takeCopy() {
    if (await isEmpty(this.#copy)) {
      if (await IOUtils.exists(this.#copy)) {
        this.problem = "damaged";
      }
      return;
    }
    await IOUtils.copy(this.#copy, this.#fresh);
    try {
      const db = await this.#connect(this.#fresh);
      try {
        await db.executeTransaction(async () => {
          await db.execute("UPDATE profile SET lifetime = ?", [newLifetime()]);
          await db.execute("DELETE FROM alerts");
          await db.execute("UPDATE records SET revision = revision + 1");
        });
      } finally {
        await db.close();
      }
    } catch (error) {
      if (!isDamage(error)) {
        throw error;
      }
      await this.#setAside(this.#copy);
      return;
    }
    await IOUtils.move(this.#fresh, this.#path);
    this.problem = "restored";
  }

  /** Its journal is used up by then: SQLite applies or drops it before it reads the first page. */
  #setAside(path) {
    return IOUtils.move(path, path.replace(/\.sqlite$/, `-damaged-${Date.now()}.sqlite`));
  }

  /** Changes and copies wait for each other: SQLite makes no copy while a change is open. */
  #inTurn(work) {
    const done = this.#turn.then(work);
    this.#turn = done.catch(() => {});
    return done;
  }

  /**
   * VACUUM INTO leaves out what was deleted.
   *
   * @returns {Promise<boolean>} whether the copy is the library as it is now
   */
  #renewCopy(db) {
    this.#copied = Date.now();
    return this.#inTurn(async () => {
      try {
        await IOUtils.remove(this.#fresh, { ignoreAbsent: true });
        await db.execute("VACUUM INTO ?", [this.#fresh]);
        await IOUtils.move(this.#fresh, this.#copy);
        this.#changedSinceCopy = false;
        return true;
      } catch (error) {
        console.error("Sennit: the Library's copy was not renewed", error.result ?? error.name);
        return false;
      }
    });
  }
}
