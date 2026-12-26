/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * The Library: everything a person writes down in Sennit, in <profile>/sennit/library.sqlite.
 *
 * In a window:
 *
 *   const library = Library.for(window);          // null in a private window, which never gets one
 *   const stop = library.listen(({ kind, id }) => draw());   // after every change; no id: many changed. No kind: all is cleared
 *   window.addEventListener("unload", stop);
 *
 *   await library.list("task", { state: "open", space: id })  // records in the person's own order
 *   await library.list(null, { search: "late bus" })  // every kind, latest first. Nothing leaves the PC.
 *   const { record, undo } = await library.add("task", { title: "Call the lab", due: "2027-01-08" });
 *   await library.change(record, { title: "Call the lab again" });   // also gives { record, undo }
 *   await library.change(record, { state: "done" });      // open, done or archived
 *   await library.move(record, beforeId);         // null puts it last
 *   await library.remove(record);                 // { undo }
 *
 * Every change resolves to { record, undo }. Give that to the window's message, which offers Undo and tells
 * the person when it came too late or was not saved:
 *
 *   gSennit.library.did("Deleted the task", library.remove(record));
 *
 * An undo you call yourself throws like any other change: Conflict when the record changed since.
 *
 * A record is { id, kind, revision, state, created, changed } and its fields: LibraryRules lists them.
 * Kinds for Home: note, task, habit, countdown. Dates are "2026-12-24", times are milliseconds.
 *
 * Always hand back the record you showed. If another window changed it since, the call throws
 * Library.Conflict with the newer record in `current`, and nothing is overwritten. If the disk is full or
 * the file cannot be written, it throws Library.NotSaved: keep the person's text and say it is not saved.
 * LibraryRules.Invalid means a wrong field.
 *
 * `await library.export()` gives everything as JSON. `const plan = await library.import(text)` only looks and
 * counts: plan.fresh, same, changed, refused. `await plan.apply()` adds them and resolves to { undo }. A
 * record that is different here is added beside it. `await library.clear(kind)` deletes for good, from every
 * file, and without a kind it clears all. Ask the person first.
 *
 * To type in a note, use a draft. It saves by itself and survives its window:
 *
 *   const draft = await library.edit(note.id, () => show(draft.text, draft.state));
 *   draft.set(textarea.value);
 *   draft.close();                                // when the card goes away; what is typed is still saved
 *
 * draft.state is "saved", "waiting", "failed" (not on the disk, tried again every 5 seconds), "apart" (another
 * window changed the same note; `draft.other` is that version and this text went on as its own note), or
 * "gone" (deleted elsewhere). The callback runs when the text or the state changed from outside.
 *
 * `library.problem` is null, "restored" (the file was damaged and the last copy is in use, at most an hour old while Sennit runs), "damaged"
 * (it was damaged and there was no copy) or "newer" (a newer Sennit wrote the file, so it is left alone).
 */

import { LibraryFile, NotSaved } from "./LibraryFile.sys.mjs";
import { LibraryRules } from "./LibraryRules.sys.mjs";

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  PrivateBrowsingUtils: "resource://gre/modules/PrivateBrowsingUtils.sys.mjs",
  Sqlite: "resource://gre/modules/Sqlite.sys.mjs",
  clearTimeout: "resource://gre/modules/Timer.sys.mjs",
  setTimeout: "resource://gre/modules/Timer.sys.mjs",
});

const SAVE_AFTER = 400;
const RETRY_AFTER = 5000;

/** Another window was faster. `current` is the record as it is now, or null when it is gone. */
class Conflict extends Error {
  name = "Conflict";
  constructor(current) {
    super("The record was changed or deleted elsewhere");
    this.current = current;
  }
}

const newId = () => Services.uuid.generateUUID().toString().slice(1, -1);

const print = async value => {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(value)));
  return new Uint8Array(bytes).toHex();
};

const listeners = new Set();
let clearings = 0; // an undo from before a clearing must not bring anything back
const drafts = new Set();
const file = new LibraryFile(PathUtils.join(PathUtils.profileDir, "sennit"));
let closing = false;
lazy.Sqlite.shutdown.addBlocker("Sennit: save drafts and close the Library", async () => {
  closing = true;
  await Promise.all([...drafts].map(draft => draft.flush()));
  await file.close();
});

const toRecord = row => ({
  ...LibraryRules.check(row.getResultByName("kind"), JSON.parse(row.getResultByName("fields"))),
  id: row.getResultByName("id"),
  kind: row.getResultByName("kind"),
  revision: row.getResultByName("revision"),
  state: row.getResultByName("state"),
  created: row.getResultByName("created"),
  changed: row.getResultByName("changed"),
});
const fieldsOf = ({ id, kind, revision, state, created, changed, ...fields }) => fields;

async function read(sql, values) {
  const records = [];
  const broken = [];
  for (const row of await file.read(sql, values)) {
    try {
      records.push(toRecord(row));
    } catch {
      broken.push(row.getResultByName("id"));
    }
  }
  if (broken.length) {
    await setAside(broken);
  }
  return records;
}

/** A record that makes no sense is moved away unchanged, so one bad row never hides the others. */
function setAside(ids) {
  return file.write(async db => {
    for (const id of ids) {
      await db.execute(
        "INSERT INTO set_aside SELECT id, kind, CAST(fields AS BLOB), ? FROM records WHERE id = ?",
        [Date.now(), id]
      );
      await db.execute("DELETE FROM records WHERE id = ?", [id]);
    }
  });
}

/**
 * The work returns a Conflict instead of throwing it, because Firefox writes everything thrown in a
 * transaction to the console, and an edit in two windows is not an error.
 */
async function write(work) {
  const result = await file.write(work);
  if (result instanceof Conflict) {
    throw result;
  }
  return result;
}

function tell(kind, id, cleared = false) {
  for (const listener of [...listeners]) {
    try {
      listener({ kind, id, cleared });
    } catch (error) {
      console.error(error);
    }
  }
}

const tellAbout = records => new Set(records.map(r => r.kind)).forEach(kind => tell(kind, null));

/** The record if it is still the one that was shown, otherwise a Conflict. */
async function same(db, { id, revision }) {
  const [row] = await db.execute("SELECT * FROM records WHERE id = ?", [id]);
  return row?.getResultByName("revision") === revision ? toRecord(row) : new Conflict(row ? toRecord(row) : null);
}

function put(db, record, position) {
  return db.execute(
    `INSERT INTO records VALUES (:id, :kind, :revision, :state,
       COALESCE(:position, (SELECT MAX(position) + 1 FROM records WHERE kind = :kind), 1), :created, :changed, :fields)
     ON CONFLICT (id) DO UPDATE SET revision = :revision, state = :state, changed = :changed, fields = :fields`,
    {
      id: record.id,
      kind: record.kind,
      revision: record.revision,
      state: record.state,
      position: position ?? null,
      created: record.created,
      changed: record.changed,
      fields: JSON.stringify(fieldsOf(record)),
    }
  );
}

async function update(record, fields, state) {
  let before;
  const after = await write(async db => {
    before = await same(db, record);
    if (before instanceof Conflict) {
      return before;
    }
    const fresh = {
      ...before,
      ...LibraryRules.merge(before.kind, fieldsOf(before), fields),
      ...(before.remind && state != "open" && { remind: null }), // Opened again, it comes back without one.
      state,
      revision: before.revision + 1,
      changed: Date.now(),
    };
    await put(db, fresh);
    if (state == "open") {
      await db.execute("UPDATE alerts SET revision = ? WHERE record = ?", [fresh.revision, before.id]);
    } else {
      await db.execute("DELETE FROM alerts WHERE record = ?", [before.id]);
    }
    return fresh;
  });
  tell(after.kind, after.id);
  return { record: after, undo: () => update(after, fieldsOf(before), before.state) };
}

/** The profile's Library, for Sennit's own modules. Windows ask Library.for(window). */
export const LibraryStore = {
  Conflict,
  NotSaved,
  Invalid: LibraryRules.Invalid,

  get problem() {
    return file.problem;
  },

  listen(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  async get(id) {
    return (await read("SELECT * FROM records WHERE id = ?", [id]))[0] ?? null;
  },

  async list(kind, { state, space, search } = {}) {
    const records = kind
      ? await read("SELECT * FROM records WHERE kind = ? ORDER BY position", [kind])
      : await read("SELECT * FROM records ORDER BY changed DESC");
    return records.filter(
      r =>
        (state === undefined || r.state == state) &&
        (space === undefined || r.space == space) &&
        (!search?.trim() || LibraryRules.matches(fieldsOf(r), search))
    );
  },

  /**
   * @param {string} [options.operation] an id of this request. Sending it again gives the same record back.
   */
  async add(kind, fields, { operation } = {}) {
    fields = LibraryRules.check(kind, fields);
    const id = newId();
    const now = Date.now();
    const sent = operation && (await print([kind, fields]));
    let repeated = false;
    const record = await write(async db => {
      if (operation) {
        const [receipt] = await db.execute("SELECT * FROM receipts WHERE operation = ?", [operation]);
        if (receipt) {
          repeated = true;
          const [row] = await db.execute("SELECT * FROM records WHERE id = ?", [receipt.getResultByName("record")]);
          const known = row && toRecord(row);
          return known && receipt.getResultByName("print") == sent ? known : new Conflict(known ?? null);
        }
        await db.execute("INSERT INTO receipts VALUES (?, ?, ?)", [operation, id, sent]);
      }
      const fresh = { ...fields, id, kind, revision: 1, state: "open", created: now, changed: now };
      await put(db, fresh);
      return fresh;
    });
    if (!repeated) {
      tell(kind, record.id);
    }
    return { record, undo: () => this.remove(record) };
  },

  /** Changes fields, the state, or both. A pending alert ends with the open state, in the same step. */
  async change(record, { state = record.state, ...fields }) {
    LibraryRules.merge(record.kind, fieldsOf(record), fields);
    if (state != record.state && !LibraryRules.canGo(record.state, state)) {
      throw new LibraryRules.Invalid(`${record.state} to ${state}`);
    }
    return update(record, fields, state);
  },

  /** Its place among its kind is not part of the record, so moving never conflicts with typing. */
  async move({ id, kind }, before = null) {
    let next = null;
    await write(async db => {
      const ids = (await db.execute("SELECT id FROM records WHERE kind = ? ORDER BY position", [kind])).map(r =>
        r.getResultByIndex(0)
      );
      const at = ids.indexOf(id);
      if (at < 0) {
        return new Conflict(null);
      }
      next = ids[at + 1] ?? null;
      ids.splice(at, 1);
      const to = ids.indexOf(before);
      ids.splice(to < 0 ? ids.length : to, 0, id);
      await db.executeCached("UPDATE records SET position = :at WHERE id = :id", ids.map((one, i) => ({ id: one, at: i + 1 })));
      return null;
    });
    tell(kind, id);
    return { undo: () => this.move({ id, kind }, next) };
  },

  async remove(record) {
    let position;
    const gone = await write(async db => {
      const now = await same(db, record);
      if (now instanceof Conflict) {
        return now;
      }
      position = (await db.execute("SELECT position FROM records WHERE id = ?", [now.id]))[0].getResultByIndex(0);
      await db.execute("DELETE FROM records WHERE id = ?", [now.id]);
      // The request stays known, so sending it again does not bring the record back.
      await db.execute("UPDATE receipts SET print = NULL WHERE record = ?", [now.id]);
      return now;
    });
    tell(gone.kind, gone.id);
    const then = clearings;
    return {
      undo: async () => {
        const back = { ...gone, revision: gone.revision + 1 };
        await write(async db => {
          const [row] = await db.execute("SELECT * FROM records WHERE id = ?", [back.id]);
          if (row || then != clearings) {
            return new Conflict(row ? toRecord(row) : null);
          }
          return put(db, back, position);
        });
        tell(back.kind, back.id);
        return { record: back, undo: () => this.remove(back) };
      },
    };
  },

  /** Everything as readable JSON. Records that were set aside come along as they were found. */
  async export() {
    const broken = await file.read("SELECT id, kind, CAST(fields AS TEXT) AS text FROM set_aside");
    return JSON.stringify(
      {
        format: "sennit-library",
        version: 1,
        records: await this.list(null),
        damaged: broken.map(row => ["id", "kind", "text"].map(name => row.getResultByName(name))),
      },
      null,
      1
    );
  },

  /** Looks at a file without changing anything. `apply()` adds what is new and gives { undo }. */
  async import(text) {
    const { records, refused } = LibraryRules.readExport(text);
    const known = new Map((await this.list(null)).map(r => [r.id, r]));
    const content = r => JSON.stringify([r.kind, r.state, fieldsOf(r)]);
    const fresh = records.filter(r => !known.has(r.id));
    const changed = records.filter(r => known.has(r.id) && content(r) != content(known.get(r.id)));
    return {
      fresh: fresh.length,
      same: records.length - fresh.length - changed.length,
      changed: changed.length,
      refused,
      apply: async () => {
        const added = [...fresh, ...changed.map(r => ({ ...r, id: newId() }))].map(r => ({ ...r, revision: 1 }));
        await write(async db => {
          for (const record of added) {
            const [row] = await db.execute("SELECT * FROM records WHERE id = ?", [record.id]);
            if (row) {
              return new Conflict(toRecord(row));
            }
          }
          for (const record of added) {
            await put(db, record);
          }
          return null;
        });
        tellAbout(added);
        return {
          undo: async () => {
            await write(db => db.executeCached("DELETE FROM records WHERE id = :id AND revision = 1", added.map(({ id }) => ({ id }))));
            tellAbout(added);
          },
        };
      },
    };
  },

  /** Deletes every record, or those of one kind, from every file. There is no undo. */
  async clear(kind = null) {
    const ids = kind ? "(SELECT id FROM records WHERE kind = ?1)" : "(SELECT id FROM records)";
    const values = kind ? [kind] : [];
    clearings++;
    await file.forget(
      async db => {
        await db.execute(`DELETE FROM receipts WHERE record IN ${ids}`, values);
        await db.execute(`DELETE FROM alerts WHERE record IN ${ids}`, values);
        await db.execute(`DELETE FROM set_aside ${kind ? "WHERE kind = ?1" : ""}`, values);
        await db.execute(`DELETE FROM records ${kind ? "WHERE kind = ?1" : ""}`, values);
        if (!kind) {
          await db.execute("DELETE FROM receipts");
          await db.execute("UPDATE profile SET lifetime = ?", [newId()]);
        }
      },
      { all: !kind }
    );
    tell(kind, null, true);
  },

  async edit(id, onChange) {
    const note = await this.get(id);
    if (!note) {
      throw new Conflict(null);
    }
    return new Draft(note, onChange);
  },
};

/** The text of a note while someone types in it. See the top of this file. */
class Draft {
  state = "saved";
  other = null;
  #note;
  #timer = null;
  #saving = null;
  #onChange;
  #stop;
  #closed = false;

  constructor(note, onChange = () => {}) {
    this.#note = note;
    this.text = note.text;
    this.#onChange = onChange;
    this.#stop = LibraryStore.listen(change => this.#hear(change));
    drafts.add(this);
  }

  get note() {
    return this.#note;
  }

  set(text) {
    if (text == this.text || this.state == "gone") {
      return;
    }
    this.text = text;
    if (this.state != "failed") {
      this.state = "waiting";
    }
    this.#later(SAVE_AFTER);
  }

  /** Saves at most once in each pause, also when someone never stops typing. */
  #later(pause) {
    if (!closing) {
      this.#timer ??= lazy.setTimeout(() => this.flush(), pause);
    }
  }

  flush() {
    lazy.clearTimeout(this.#timer);
    this.#timer = null;
    this.#saving = (this.#saving ?? Promise.resolve()).then(() => this.#save());
    return this.#saving;
  }

  async #save() {
    const { text } = this;
    const was = this.state;
    if (this.state == "gone" || text == this.#note.text) {
      if (this.state != "gone") {
        this.state = this.other ? "apart" : "saved";
      }
      return this.#end();
    }
    try {
      try {
        this.#note = (await LibraryStore.change(this.#note, { text })).record;
        this.state = this.other ? "apart" : "saved";
      } catch (error) {
        if (!(error instanceof Conflict)) {
          throw error;
        }
        // Both versions stay. This one goes on as a note of its own.
        const { title, space, source } = this.#note;
        const mine = (await LibraryStore.add("note", { text, title, space, source })).record;
        this.other = error.current;
        this.#note = mine;
        this.state = "apart";
      }
      if (this.text != text) {
        this.state = this.state == "apart" ? "apart" : "waiting";
        this.#later(SAVE_AFTER);
      }
    } catch (error) {
      this.state = "failed";
      if (error instanceof NotSaved) {
        this.#later(RETRY_AFTER); // A text that is too long fails until it changes.
      }
    }
    if (this.state != was && !this.#closed) {
      this.#onChange();
    }
    return this.#end();
  }

  async #hear({ kind, id, cleared }) {
    if ((kind && kind != this.#note.kind) || (id && id != this.#note.id)) {
      return;
    }
    const now = !cleared ? await LibraryStore.get(this.#note.id).catch(() => this.#note) : null;
    if (now?.revision == this.#note.revision) {
      return;
    }
    // Something typed and not yet saved is sorted out when it is saved. Clearing everything clears it too.
    if (!cleared && this.text != this.#note.text) {
      return;
    }
    if (now) {
      this.#note = now;
      this.text = now.text;
    } else {
      this.text = "";
      this.state = "gone";
    }
    if (!this.#closed) {
      this.#onChange();
    }
  }

  close() {
    this.#closed = true;
    return this.flush();
  }

  #end() {
    if (this.#closed && this.state != "failed" && !this.#timer) {
      this.#stop();
      drafts.delete(this);
    }
  }
}

export const Library = {
  Conflict,
  NotSaved,
  Invalid: LibraryRules.Invalid,

  /** Null in a private window. */
  for(window) {
    return lazy.PrivateBrowsingUtils.isWindowPrivate(window) ? null : LibraryStore;
  },
};
