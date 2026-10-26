"""Run the actual repair functions against synthetic rows entirely in memory."""
import ast
import json
import re
from pathlib import Path
from html.parser import HTMLParser

source = Path(__file__).with_name('science-repairs.py')
tree = ast.parse(source.read_text(encoding='utf-8'))
functions = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name in {'js', 'row_span', 'fix'}]
assert len(functions) == 3
ns = {'json': json, 're': re}
exec(compile(ast.Module(body=functions, type_ignores=[]), str(source), 'exec'), ns)
checks = 0

class ScriptCounter(HTMLParser):
    def __init__(self):
        super().__init__()
        self.count = 0
    def handle_starttag(self, tag, attrs):
        if tag == 'script':
            self.count += 1

payload = '</ScRiPt><script>window.__repair_xss=1</script>&>\u2028\u2029 Zoë 🌙'
for field in ('t', 'q', 'a', 'w', 'ex'):
    row = {'t': 'Title', 'q': 'Question?', 'a': 'right', 'w': ['wrong1', 'wrong2', 'wrong3'], 'ex': 'Explanation'}
    row[field] = [payload, 'wrong2', 'wrong3'] if field == 'w' else payload
    historical = '[' + ','.join(json.dumps(v, ensure_ascii=False) for v in row.values()) + ']'
    ns.update(Q={'case': row}, LOG=[], h='<script>const Q=[' + historical + '];</script>')
    ns['fix']('case', 'security regression')
    encoded = ns['h'].removeprefix('<script>const Q=[').removesuffix('];</script>')
    assert not re.search(r'[<>&\u2028\u2029]', encoded)
    assert json.loads(encoded) == list(row.values())
    parser = ScriptCounter()
    parser.feed(ns['h'])
    assert parser.count == 1
    # A second pass must find the safe representation without a duplicate or data loss.
    ns['fix']('case', 'second safe pass')
    assert ns['LOG'][-1]['after'] == row
    checks += 4

ns['h'] = '["Title","Question?",1],["Title","Question?",2]'
try:
    ns['row_span']('Title', 'Question?')
    raise RuntimeError('duplicate row accepted')
except AssertionError as error:
    assert error.args[0][0] == 'dup row'
    checks += 1
print(f'PASS {checks} repair-script security checks; no files written')
