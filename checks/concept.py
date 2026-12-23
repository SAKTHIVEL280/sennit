"""Rule models and deterministic SQLite interleavings. No network or browser required."""
from collections import deque
from contextlib import ExitStack, closing as close_resource
from itertools import product, permutations
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory
from typing import NamedTuple

def explore(start, edges, depth):
    queue = deque([(start, ())])
    seen, tested = {start}, 0
    while queue:
        state, path = queue.popleft()
        if len(path) >= depth:
            continue
        for label, new, error in edges(state):
            tested += 1
            trace = path + (label,)
            if error:
                return ' -> '.join(trace) + ' [' + error + ']'
            if new not in seen:
                seen.add(new)
                queue.append((new, trace))
    return f'PASS {len(seen)} states / {tested} transitions (depth {depth})'

class Reminder(NamedTuple):
    generation: int = 1
    revision: int = 1
    status: str = 'armed'
    inflight: tuple = ()
    queued: tuple = ()
    delivered: tuple = ()

def reminders(s, policy):
    token = (s.generation, s.revision)
    def matches(t):
        if policy == 'status only':
            return True
        if policy == 'revision only':
            return t[1] == s.revision
        return t == token
    if s.status == 'deleted':
        yield 'recreate', Reminder(s.generation+1, inflight=s.inflight, queued=s.queued,
                                     delivered=s.delivered), ''
    else:
        for op, target in [('delete','deleted'),('complete','done'),('archive','archived')]:
            yield op, s._replace(status=target, revision=s.revision+1), ''
    if s.status in ('done','archived'):
        yield 'reopen', s._replace(status='idle', revision=s.revision+1), ''
    if s.status in ('armed','idle'):
        yield 'set alert', s._replace(status='armed',revision=s.revision+1), ''
    if s.status == 'armed':
        yield 'dismiss', s._replace(status='idle', revision=s.revision+1), ''
        if not s.inflight:
            yield 'request', s._replace(inflight=token), ''
    if s.inflight:
        # The OS can finish an older request after a clear or reinstall.
        yield 'OS accepts', s._replace(inflight=(),queued=s.inflight), ''
    if s.queued:
        yield 'OS displays generic alert', s._replace(queued=(),delivered=s.queued), ''
    if s.delivered:
        allowed = s.status == 'armed' and matches(s.delivered)
        violation = allowed and s.delivered != token
        if s.status == 'armed' and s.delivered == token and not allowed:
            raise ValueError('Valid click was lost')
        yield 'click', s._replace(delivered=()), 'wrong record or revision' if violation else ''

class Layout(NamedTuple):
    value: str = 'top'
    revision: int = 0
    rollback: tuple = ()
    other_edit: bool = False
    generation: int = 1

def layouts(s, policy):
    if not s.rollback:
        yield 'A applies left', Layout('left',s.revision+1,(s.value,s.revision+1,s.generation),False,s.generation), ''
    else:
        for value in ('right','left','top'):
            if value != s.value:
                yield 'B sets '+value, s._replace(value=value,revision=s.revision+1,other_edit=True), ''
        yield 'recreate Space', Layout('right',0,s.rollback,True,s.generation+1), ''
        old, written, generation = s.rollback
        revert = {'blind': True,'value only': s.value=='left','revision only': s.revision==written,
                  'fixed': (s.generation,s.revision)==(generation,written)}[policy]
        final = old if revert else s.value
        expected = s.value if s.other_edit else old
        yield 'A render fails', Layout(final,s.revision+int(revert),generation=s.generation), 'lost edit' if final!=expected else ''

def routing(policy):
    # Same URL. Independent dimensions include a second private session and changed login.
    n = 0
    for bits in product(*([[True,False]]*7+[[False,True]]*2)):
        profile,session,container,space,window,login,exists,conflict,private = bits
        n += 1
        if policy == 'profile only' and not private and session and exists and not conflict and login and space and window:
            action = 'offer' if profile else 'prompt'
        elif policy == 'container only' and not private and session and exists and not conflict and space and window:
            action = 'offer' if profile and container else 'prompt'
        elif private or not session or not profile:
            action = 'hide'
        elif not exists or conflict or not login or not container:
            action = 'prompt'
        elif not space or not window:
            action = 'switch by consent'
        else:
            action = 'offer'
        # Independent outcomes in order of precedence.
        if private or not (profile and session):
            expected = 'hide'
        elif not all((exists,login,container)) or conflict:
            expected = 'prompt'
        elif (space,window) != (True,True):
            expected = 'switch by consent'
        else:
            expected = 'offer'
        if action != expected:
            return f'[{action} instead of {expected}, same container={container}, confirmed context={login}]'
    return f'PASS {n} same-address cases'

def closing(policy):
    count=0
    for committed,same_tab,same_navigation,unchanged,same_context,consent,warning_ok in product([True,False],repeat=7):
        count+=1
        close = committed and consent and warning_ok
        if policy == 'fixed':
            close = close and same_tab and same_navigation and unchanged and same_context
        expected = all((committed,same_tab,same_navigation,unchanged,same_context,consent,warning_ok))
        if close != expected:
            return '[closed changed page after save]' if close else '[lost an eligible close]'
    return f'PASS {count} close decisions'

def interleavings():
    """All orderings of two write/response pairs plus zero or one independent event."""
    for extra in ((), ('reset',), ('restart',)):
        for ordered in permutations(('A', 'B', 'reply A', 'reply B', *extra)):
            if all(ordered.index(k) < ordered.index('reply '+k) for k in 'AB'):
                for a,b in product(('failure','success'), repeat=2):
                    yield ordered, {'A':a, 'B':b}


def overlap_witness():
    """Apply the single-field CAS rule verbatim to two failed overlapping renders."""
    value, revision = 'top', 0
    undos = {}
    for window, target in [('A','left'),('B','right')]:
        revision += 1
        undos[window] = (value, revision)
        value = target
    for window in 'AB':
        old, written = undos[window]
        if revision == written:
            revision += 1
            value = old
    if value == 'top':
        raise RuntimeError('Old rule no longer demonstrates overlapping failure')
    print(f'layout revision-only rollback: A writes left -> B writes right -> '
          f'A fails -> B fails [expected top, got {value}]')


def sqlite_races():
    """Two clients, one disposable on-disk DB. Each step commits before the next."""
    positions = {'A':'left', 'B':'right', 'reset':'top'}
    with TemporaryDirectory() as directory, ExitStack() as stack:
        path = Path(directory) / 'layout.sqlite'
        def connect():
            return stack.enter_context(close_resource(sqlite3.connect(path, isolation_level=None)))
        db = connect()
        db.execute("""CREATE TABLE edits (
            revision INTEGER PRIMARY KEY AUTOINCREMENT,
            edge TEXT NOT NULL,
            state TEXT NOT NULL CHECK(state IN ('pending','success','failure'))
        )""")
        counts = {'schedules':0, 'prefixes':0, 'restarts':0, 'replays':0}
        for ordered, outcomes in interleavings():
            counts['schedules'] += 1
            db.execute("DELETE FROM edits")
            clients = {'A': db, 'B': connect()}
            revisions = {}
            for i, event in enumerate(ordered):
                counts['prefixes'] += 1
                if event == 'restart':
                    for conn in clients.values():
                        conn.close()
                    db = connect()
                    clients = {'A':db,'B':connect()}
                    db.execute("UPDATE edits SET state='failure' WHERE state='pending'")
                    counts['restarts'] += 1
                elif event.startswith('reply '):
                    k = event[-1]
                    update = "UPDATE edits SET state=? WHERE revision=? AND state='pending'"
                    clients[k].execute(update, (outcomes[k], revisions[k]))
                    # Late conflicting responses must never reverse a settled decision.
                    opposite = 'failure' if outcomes[k] == 'success' else 'success'
                    changed = clients[k].execute(update, (opposite, revisions[k])).rowcount
                    if changed:
                        raise RuntimeError(f'Conflicting replay changed {ordered[:i+1]}')
                    counts['replays'] += 1
                else:
                    status = 'success' if event == 'reset' else 'pending'
                    revisions[event] = clients.get(event,db).execute(
                        'INSERT INTO edits(edge,state) VALUES (?,?)',
                        (positions[event],status)).lastrowid

                # Independent oracle: replay only confirmed requests in submission order.
                prefix = ordered[:i+1]
                expected = 'top'
                for j, name in enumerate(prefix):
                    if name == 'reset':
                        expected = 'top'
                    elif name in outcomes and outcomes[name] == 'success':
                        reply = ordered.index('reply '+name)
                        if reply <= i and 'restart' not in ordered[j:reply]:
                            expected = positions[name]
                for conn in clients.values():
                    row = conn.execute("""SELECT edge FROM edits WHERE state='success'
                                          ORDER BY revision DESC LIMIT 1""").fetchone()
                    actual = row[0] if row else 'top'
                    if actual != expected:
                        raise RuntimeError((prefix,outcomes,actual,expected))
            clients['B'].close()
        if counts != {'schedules':264, 'prefixes':1296, 'restarts':120, 'replays':528}:
            raise RuntimeError(f'Incomplete SQLite interleaving coverage: {counts}')
        print('layout SQLite PASS', counts)


def delayed_close(policy):
    """A prompt and queued callback can both outlive the selected document."""
    hazards = ('replacement','reload same address','edited draft','context switch',
               'upload started','lost engine signal')
    scenarios = [('none', -1)] + list(product(hazards, range(3)))
    count = 0
    for (change, slot), gates in product(scenarios, product([True,False], repeat=3)):
        count += 1
        committed, consent, warning_accepted = gates
        saved = (1,1,1,1,False,True)
        state = list(saved)
        eligible = committed
        for stage in range(3):
            if stage == slot:
                field = hazards.index(change)
                state[field] = (2,2,2,2,True,False)[field]
            if stage == 0:
                eligible = eligible and consent and tuple(state) == saved
            elif stage == 1:
                eligible = eligible and warning_accepted
                if policy != 'review only':
                    eligible = eligible and tuple(state) == saved
            elif policy == 'fixed':
                # Model one serialized engine action after the last asynchronous boundary.
                eligible = eligible and tuple(state) == saved
        if eligible != (change == 'none' and all(gates)):
            return f'[{change} before {("review","warning reply","dispatch")[slot]}]'
    return f'PASS {count} prompt schedules'


if __name__ == '__main__':
    for name,check,variants in [
        ('reminders',lambda p:explore(Reminder(),lambda s:reminders(s,p),9),['status only','revision only']),
        ('layout',lambda p:explore(Layout(),lambda s:layouts(s,p),7),['blind','value only','revision only']),
        ('routing',routing,['profile only','container only']),
        ('close',closing,['after commit'])]:
        for policy in variants+['fixed']:
            outcome = check(policy)
            print(name,policy,outcome)
            if outcome.startswith('PASS') != (policy=='fixed'):
                raise SystemExit('Unexpected result')
    overlap_witness()
    sqlite_races()
    for variant in ('review only', 'warning reply only', 'fixed'):
        outcome = delayed_close(variant)
        print('delayed close',variant,outcome)
        if outcome.startswith('PASS') != (variant == 'fixed'):
            raise SystemExit('Unexpected delayed close decision')
