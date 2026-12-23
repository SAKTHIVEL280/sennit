"""Executable slice of Pick up here. SQLite profile and local callback registry."""
from contextlib import closing, contextmanager
import re
import sqlite3
import uuid
from pathlib import Path

class Conflict(Exception):
    """The requested edit no longer owns this revision."""

class Library:
    @staticmethod
    def begin_restore(path):
        """Call with all writers quiesced, before copying the offline backup."""
        Path(str(Path(path).resolve())+'.restore-pending').touch()

    def __init__(self, path, *, restoring=False):
        self.path = Path(path).resolve()
        self.registry = str(self.path) + '.registrations'
        self.marker = Path(str(self.path)+'.restore-pending')
        if restoring:
            self.begin_restore(path)
        with self.connection(recovery=restoring) as db:
            db.executescript("""
            CREATE TABLE IF NOT EXISTS profile(singleton INTEGER PRIMARY KEY CHECK(singleton=1),
              lifetime TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS tasks(
              id TEXT PRIMARY KEY, source TEXT NOT NULL, note TEXT NOT NULL,
              revision INTEGER NOT NULL, state TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS alerts(
              token TEXT PRIMARY KEY, task TEXT UNIQUE REFERENCES tasks(id) ON DELETE CASCADE,
              revision INTEGER NOT NULL);
            CREATE TABLE IF NOT EXISTS receipts(
              operation TEXT PRIMARY KEY, task TEXT NOT NULL);
            """)

            with db:
                db.execute("BEGIN IMMEDIATE")
                db.execute("INSERT OR IGNORE INTO profile VALUES(1,?)", (uuid.uuid4().hex,))
                if restoring:
                    # Restore offline, before handing the library to any consumer.
                    db.execute("UPDATE profile SET lifetime=?", (uuid.uuid4().hex,))
                    db.execute("DELETE FROM local.active")
                    db.execute("DELETE FROM alerts")
                    db.execute("UPDATE tasks SET revision=revision+1")
                self.lifetime = db.execute("SELECT lifetime FROM profile").fetchone()[0]

        if restoring:
            self.marker.unlink()

    @contextmanager
    def connection(self, *, recovery=False):
        if self.marker.exists() and not recovery:
            raise Conflict('restore incomplete')
        with closing(sqlite3.connect(self.path, timeout=5)) as db:
            db.execute("PRAGMA foreign_keys=ON")
            db.execute("ATTACH DATABASE ? AS local", (self.registry,))
            # This fixture uses on-disk rollback journals for the attached pair.
            for schema in ('main','local'):
                version = db.execute(f"PRAGMA {schema}.user_version").fetchone()[0]
                if version not in (0,1):
                    raise Conflict('unsupported database version')
                if version == 0 and db.execute(
                        f"SELECT 1 FROM {schema}.sqlite_master LIMIT 1").fetchone():
                    raise Conflict('unrecognized existing store')
                if db.execute(f"PRAGMA {schema}.journal_mode").fetchone()[0] != 'delete':
                    raise RuntimeError("Expected rollback journal mode")
            for schema in ('main','local'):
                if db.execute(f"PRAGMA {schema}.user_version").fetchone()[0] == 0:
                    db.execute(f"PRAGMA {schema}.user_version=1")
            db.execute("CREATE TABLE IF NOT EXISTS local.active(token TEXT PRIMARY KEY)")
            yield db

    @contextmanager
    def write(self):
        with self.connection() as db:
            with db:
                db.execute("BEGIN IMMEDIATE")
                if db.execute("SELECT lifetime FROM profile").fetchone() != (self.lifetime,):
                    raise Conflict('profile replaced')
                yield db

    @staticmethod
    def _arm(db, task, revision):
        token = uuid.uuid4().hex
        db.execute("INSERT INTO alerts VALUES(?,?,?)", (token,task,revision))
        db.execute("INSERT INTO local.active VALUES(?)", (token,))

    def save(self, operation, source, note, checkpoint=lambda _:None):
        """Create a sample task and a pending callback together."""
        # This test fixture accepts fictional origins only. No free-form URL parsing.
        if type(operation) is not str or not re.fullmatch(r'[A-Za-z0-9_-]{1,64}',operation):
            raise ValueError('invalid operation ID')
        if type(source) is not str or not re.fullmatch(r'https://[a-z]{1,63}\.example',source):
            raise ValueError('expected a sample origin')
        if type(note) is not str or len(note)>160 or '\0' in note:
            raise ValueError('invalid draft')
        with self.write() as db:
            old = db.execute("""SELECT r.task,t.source,t.note FROM receipts r
                LEFT JOIN tasks t ON t.id=r.task WHERE operation=?""",(operation,)).fetchone()
            if old:
                if old[1] is None or old[1:] != (source,note):
                    raise Conflict('operation deleted or reused with different contents')
                return old[0]
            task = uuid.uuid4().hex
            db.execute("INSERT INTO tasks VALUES(?,?,?,1,'open')",(task,source,note))
            checkpoint('task')
            self._arm(db, task, 1)
            checkpoint('alert')
            db.execute("INSERT INTO receipts VALUES(?,?)",(operation,task))
            checkpoint('receipt')
        checkpoint('commit')
        return task

    def change(self, task, revision, action):
        if type(revision) is not int or not 0 < revision < 2**63-1:
            raise ValueError('invalid revision')
        if type(task) is not str or not re.fullmatch(r'[a-f0-9]{32}',task):
            raise ValueError('invalid record')
        states = {'done':'done','archive':'archived','reopen':'open','rearm':'open',
                  'dismiss':'open','delete':None}
        if type(action) is not str or action not in states:
            raise ValueError('invalid action')
        target = states[action]
        with self.write() as db:
            row = db.execute("SELECT state FROM tasks WHERE id=? AND revision=?",
                             (task,revision)).fetchone()
            if not row:
                raise Conflict('stale revision')
            if action == 'dismiss' and not db.execute(
                    "SELECT 1 FROM alerts WHERE task=?", (task,)).fetchone():
                raise Conflict('no pending alert')
            db.execute("DELETE FROM local.active WHERE token IN (SELECT token FROM alerts WHERE task=?)", (task,))
            if action=='delete':
                db.execute("DELETE FROM tasks WHERE id=?", (task,))
                return
            if (row[0],action) not in {
                ('open','done'),('open','archive'),('open','rearm'),('open','dismiss'),
                ('done','archive'),('done','reopen'),('archived','reopen')}:
                raise Conflict('invalid transition')
            db.execute("UPDATE tasks SET state=?, revision=revision+1 WHERE id=?",(target,task))
            db.execute("DELETE FROM alerts WHERE task=?", (task,))
            if action=='rearm':
                self._arm(db, task, revision+1)

    def resolve(self, token):
        if type(token) is not str or not re.fullmatch(r'[a-f0-9]{32}',token):
            return None
        with self.connection() as db:
            return db.execute("""SELECT source,note FROM tasks t JOIN alerts a
                ON t.id=a.task AND t.revision=a.revision JOIN local.active l ON l.token=a.token
                WHERE a.token=? AND t.state='open' AND (SELECT lifetime FROM profile)=?""",
                (token,self.lifetime)).fetchone()
