"""Exercise the normative Home table in docs/home.md with an independent event model."""
from itertools import product
from pathlib import Path

root = Path(__file__).resolve().parents[1]
columns = ('Event', 'Here', 'Elsewhere', 'Private', 'Last exit', 'Target', 'Outcome')
header = '| ' + ' | '.join(columns) + ' |'


def rules_from(markdown, header=header):
    if markdown.count(header) != 1:
        raise ValueError('Expected one Home decision table')
    lines = markdown.split(header)[1].strip().splitlines()
    rules = []
    for line in lines[1:]:
        if not line.startswith('|'):
            break
        fields = tuple(x.strip() for x in line.strip('|').split('|'))
        if len(fields) != len(header.split('|')) - 2:
            raise ValueError('Bad row: ' + line)
        rules.append(fields)
    return rules


def expected(event, here, elsewhere, private, exit_last, target):
    # Compute from actual example tabs, including sleeping tabs and hidden Spaces.
    open_tabs = {'empty': [], 'awake': ['active'], 'asleep': ['sleeping']}[here]
    other_tabs = ['hidden'] if elsewhere == 'yes' else []
    if event in ('enter', 'closed'):
        if open_tabs:
            return 'tabs'
        if event == 'closed' and not other_tabs and exit_last == 'yes':
            return 'exit'
        return 'empty-blank' if private == 'yes' else 'empty-local'
    # Both commands are explicit. Only the normal window can reuse a personal target.
    if event == 'new':
        if private == 'yes' or target == 'blank':
            return 'tab-blank'
        return 'tab-site' if target == 'site' else 'tab-local'
    if private == 'no' and target == 'site':
        return 'tab-site'
    surface = 'overlay' if open_tabs else 'empty'
    return surface + ('-blank' if private == 'yes' else '-local')


def mismatch(rules):
    used = set()
    cases = 0
    for event, targets in [('enter', ['-']), ('closed', ['-']),
                           ('home', ['local', 'site']), ('new', ['blank', 'site', 'local'])]:
        for values in product(['empty', 'awake', 'asleep'], ['no', 'yes'], ['no', 'yes'],
                              ['no', 'yes'], targets):
            case = (event, *values)
            hits = [i for i, rule in enumerate(rules)
                    if all(key == '*' or key == val for key, val in zip(rule[:-1], case))]
            want = expected(*case)
            got = [rules[i][-1] for i in hits]
            if got != [want]:
                raise ValueError(f'{case}: expected {want}, found {got}')
            used.update(hits)
            cases += 1
    if len(used) != len(rules):
        raise ValueError('Unreachable rule')
    return cases


def verify_close(rows, surfaces):
    # Treat each page with the same appearance as a separate focus target.
    controls = {
        'empty-blank': 'stay', 'empty-local': 'stay',
        'overlay-blank': 'dismiss', 'overlay-local': 'dismiss',
        'tab-blank': 'request-close', 'tab-local': 'request-close',
        'tab-site': 'request-close', 'tabs': 'request-close'
    }
    if set(controls) != surfaces or len(rows) != len(controls):
        raise ValueError('Unexpected or missing Ctrl+W surface')
    for name, action in controls.items():
        actual = [(same, changed) for key, same, changed in rows if key == name]
        if actual != [(action, 'cancel')]:
            raise ValueError(f'Ctrl+W on {name}: expected {action} or cancel, got {actual}')


def main():
    text = (root / 'docs/home.md').read_text(encoding='utf8')
    rules = rules_from(text)
    cases = mismatch(rules)
    # Every row must matter. Detect both uncovered states and overlapping decisions.
    mutations = 0
    for i, row in enumerate(rules):
        for broken in [rules[:i] + rules[i+1:], rules + [row],
                       rules[:i] + [(*row[:-1], 'exit' if row[-1] != 'exit' else 'tab-site')] + rules[i+1:]]:
            try:
                mismatch(broken)
            except ValueError:
                mutations += 1
            else:
                raise RuntimeError(f'Undetected rule change: {row}')
    surfaces = {row[-1] for row in rules} - {'exit'}
    close = rules_from(text, '| Surface | Stable target | Replaced target |')
    verify_close(close, surfaces)
    for i, row in enumerate(close):
        for col in (1, 2):
            altered = list(row)
            altered[col] = 'stay' if row[col] != 'stay' else 'request-close'
            try:
                verify_close(close[:i] + [tuple(altered)] + close[i+1:], surfaces)
            except ValueError:
                continue
            raise RuntimeError('Undetected Ctrl+W rule change')
    print(f'PASS Ctrl+W: {2*len(close)} outcomes, {2*len(close)} broken variants rejected')
    print(f'PASS Home contract: {cases} combinations, {len(rules)} rules, {mutations} broken variants rejected')


if __name__ == '__main__':
    main()
