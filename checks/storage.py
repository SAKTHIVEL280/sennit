"""Test the real SQLite slice against temporary files and abrupt process exits."""
from contextlib import closing
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
import os, sqlite3, subprocess, sys, tempfile, unittest

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from prototype.store import Library, Conflict
SOURCE='https://trails.example'
NOTE='Find the return train'

def abrupt(stage):
    if stage==sys.argv[2]:
        os._exit(41)

class Persistence(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path=Path(tmp.name)/'profile.db'
        self.lib=Library(self.path)

    def query(self,sql):
        with closing(sqlite3.connect(self.path)) as db:
            return db.execute(sql).fetchall()

    def counts(self):
        return tuple(self.query('SELECT count(*) FROM '+table)[0][0]
                     for table in ['tasks','alerts','receipts'])

    def token(self):
        return self.query("SELECT token FROM alerts")[0][0]

    def save(self):
        return self.lib.save('op',SOURCE,NOTE)

    def test_repeated_operation_cannot_acknowledge_a_different_draft(self):
        self.save()
        with self.assertRaises(Conflict):
            self.lib.save('op',SOURCE,'Different draft')
        self.assertEqual(self.lib.resolve(self.token()),(SOURCE,NOTE))

    def test_deleted_operation_does_not_return_a_phantom_success(self):
        task=self.save()
        self.lib.change(task,1,'delete')
        with self.assertRaises(Conflict):
            self.save()
        self.assertEqual(self.counts(),(0,0,1))

    def test_backup_restore_does_not_revive_an_old_callback(self):
        self.save()
        token=self.token()
        restored=self.path.with_name('restored.db')
        with closing(sqlite3.connect(self.path)) as src,closing(sqlite3.connect(restored)) as dst:
            src.backup(dst)
        self.lib.change(self.save(),1,'delete')
        copy=Library(restored)
        self.assertIsNone(copy.resolve(token))

    def test_same_path_rewind_after_delete(self):
        task=self.save()
        token=self.token()
        backup=self.path.read_bytes()
        self.lib.change(task,1,'delete')
        self.path.write_bytes(backup)  # no connection open
        self.assertIsNone(Library(self.path).resolve(token))

    def test_full_restore_requires_fresh_registration(self):
        task=self.save()
        token=self.token()
        backup=self.path.read_bytes()
        registry=Path(self.lib.registry)
        old_registry=registry.read_bytes()
        self.lib.change(task,1,'delete')
        Library.begin_restore(self.path)
        self.path.write_bytes(backup)
        registry.write_bytes(old_registry)
        with self.assertRaises(Conflict):
            Library(self.path)
        restored=Library(self.path, restoring=True)
        self.assertIsNone(restored.resolve(token))
        self.assertEqual(self.counts(),(1,0,1))
        with self.assertRaises(Conflict):
            self.lib.change(task,1,'delete')
        restored.change(task,2,'rearm')
        self.assertNotEqual(token,self.token())
        self.assertEqual(restored.resolve(self.token()),(SOURCE,NOTE))

    def test_missing_registration_fails_closed(self):
        task=self.save()
        old=self.token()
        Path(self.lib.registry).unlink()
        self.assertIsNone(self.lib.resolve(old))
        self.lib.change(task,1,'rearm')
        self.assertIsNone(self.lib.resolve(old))
        self.assertEqual(self.lib.resolve(self.token()),(SOURCE,NOTE))

    def test_rejected_edit_keeps_registration(self):
        task=self.save()
        old=self.token()
        with self.assertRaises(Conflict):
            self.lib.change(task,1,'reopen')
        self.assertEqual(self.lib.resolve(old),(SOURCE,NOTE))

    def test_stale_action_cannot_dismiss_a_new_alert(self):
        task=self.save()
        self.lib.change(task,1,'rearm')
        with self.assertRaises(Conflict):
            self.lib.change(task,1,'dismiss')
        self.assertEqual(self.lib.resolve(self.token()),(SOURCE,NOTE))

    def test_no_alert_to_dismiss(self):
        task=self.save()
        self.lib.change(task,1,'dismiss')
        with self.assertRaises(Conflict):
            self.lib.change(task,2,'dismiss')
        self.assertEqual(self.query("SELECT revision FROM tasks"),[(2,)])

    def test_pre_restore_window_cannot_change_matching_revision(self):
        task=self.save()
        old_window=Library(self.path)
        old_window.change(task,1,'rearm')
        backup=self.path.read_bytes()
        old_window.change(task,2,'rearm')
        self.path.write_bytes(backup)
        new_window=Library(self.path,restoring=True)
        with self.assertRaises(Conflict):
            old_window.change(task,3,'delete')
        new_window.change(task,3,'rearm')
        self.assertEqual(new_window.resolve(self.token()),(SOURCE,NOTE))
        self.assertIsNone(old_window.resolve(self.token()))

    def test_old_window_cannot_save_to_replaced_profile(self):
        Library(self.path,restoring=True)
        with self.assertRaises(Conflict):
            self.save()

    def test_invalid_payloads_never_create_records(self):
        for source in ['', 'file:///test', 'https://user:pass@trails.example', b'blob',
                       'https://trails.example?session=value', 'https://outside.invalid']:
            with self.subTest(source=source),self.assertRaises(ValueError):
                self.lib.save('op',source,NOTE)
        for note in [123,b'wrong',None,'a'*161,'a\0b']:
            with self.subTest(note=note),self.assertRaises(ValueError):
                self.lib.save('op',SOURCE,note)
        self.assertEqual(self.counts(),(0,0,0))

    def test_only_integer_revision_accepted(self):
        task=self.save()
        for revision in (True,1.0,'1',0,-1):
            with self.subTest(revision=revision),self.assertRaises(ValueError):
                self.lib.change(task,revision,'delete')
        self.assertEqual(self.counts(),(1,1,1))

    def test_failed_restore_cannot_be_opened_normally(self):
        self.save()
        old=self.token()
        with closing(sqlite3.connect(self.path)) as db:
            db.execute("""CREATE TRIGGER stop_cleanup BEFORE DELETE ON alerts
                          BEGIN SELECT RAISE(ABORT, 'simulated failure'); END""")
        with self.assertRaises(sqlite3.IntegrityError):
            Library(self.path,restoring=True)
        with self.assertRaises(Conflict):
            Library(self.path)
        with self.assertRaises(Conflict):
            self.lib.resolve(old)
        with closing(sqlite3.connect(self.path)) as db:
            db.execute('DROP TRIGGER stop_cleanup')
        recovered=Library(self.path,restoring=True)
        self.assertIsNone(recovered.resolve(old))
        self.assertEqual(self.counts(),(1,0,1))

    def test_future_schema_is_untouched(self):
        for suffix in ('','.registrations'):
            with self.subTest(suffix=suffix):
                path=self.path.with_name('future'+str(len(suffix))+'.db')
                future=Path(str(path)+suffix)
                with closing(sqlite3.connect(future)) as db:
                    db.execute('PRAGMA user_version=9999')
                before=future.read_bytes()
                with self.assertRaises(Conflict):
                    Library(path)
                self.assertEqual(future.read_bytes(),before)

    def test_restart_at_each_write_boundary(self):
        for stage in ['task','alert','receipt','commit']:
            with self.subTest(stage=stage):
                result=subprocess.run([sys.executable,__file__,'worker',stage,str(self.path)])
                self.assertEqual(result.returncode,41)
                self.assertEqual(self.counts(),(1,1,1) if stage=='commit' else (0,0,0))
                self.assertEqual(self.query('PRAGMA integrity_check'),[('ok',)])
                self.assertEqual(self.query('PRAGMA foreign_key_check'),[])
        self.save()
        self.assertEqual(self.counts(),(1,1,1))
        self.assertEqual(Library(self.path).resolve(self.token()),(SOURCE,NOTE))

    def test_concurrent_retry_and_competing_edits(self):
        start=Barrier(8,timeout=10)
        def run(_):
            start.wait()
            return self.save()
        with ThreadPoolExecutor(8) as pool:
            tasks=set(pool.map(run,range(8)))
        self.assertEqual(len(tasks),1)
        self.assertEqual(self.counts(),(1,1,1))
        old=self.token()
        task=tasks.pop()
        race=Barrier(2,timeout=10)
        def edit(action):
            race.wait()
            try:
                self.lib.change(task,1,action)
                return 1
            except Conflict:
                return 0
        with ThreadPoolExecutor(2) as pool:
            self.assertEqual(sum(pool.map(edit,['done','rearm'])),1)
        self.assertIsNone(self.lib.resolve(old))

    def test_reopen_dismiss_and_cross_profile(self):
        task=self.save()
        old=self.token()
        self.assertIsNone(Library(self.path.with_name('other.db')).resolve(old))
        for i,action in enumerate(['done','archive','reopen','rearm','dismiss'],1):
            self.lib.change(task,i,action)
            self.assertIsNone(self.lib.resolve(old))
            self.assertEqual(self.counts(),(1,int(action=='rearm'),1))
            if action=='rearm':
                old=self.token()
                self.assertEqual(self.lib.resolve(old),(SOURCE,NOTE))

if __name__=='__main__':
    if sys.argv[1:2]==['worker']:
        Library(sys.argv[3]).save('op',SOURCE,NOTE,abrupt)
    else:
        unittest.main(verbosity=2)
