"""Refresh and verify the Slides catalogue on the LobeHub device host.

Run from the deployed Slides checkout with the adapter's locked Python environment.
Only the existing owner sessions are used. Without --refresh this is read-only.
"""

import argparse
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'mcp-adapter'))
from contract import compile_contract

TARGETS = (
    ('joachim-brindeau', '851a9a6a-eabb-4139-af83-303be64aa270', False),
    ('benjamin-visser', '2e07fc0b-53f2-4bb4-8c7c-5cc29e8e02c9', True),
    ('chloe-liebgott', 'd90dbeac-04db-4511-94b2-d0b481cde58a', True),
)


def check_catalogue(tools, operations, writes):
    expected = {op.name: (op.description, op.validator.schema) for op in operations if writes or not op.write}
    actual = {t['toolName']: (t['description'], t['inputSchema']) for t in tools}
    if len(actual) != len(tools):
        raise ValueError('duplicate tools')
    if actual != expected:
        changed = sorted(name for name in actual.keys() & expected.keys() if actual[name] != expected[name])
        raise ValueError(f'catalogue drift: missing={sorted(expected.keys() - actual.keys())}, '
                         f'extra={sorted(actual.keys() - expected.keys())}, changed={changed}')


def lh(owner, *args):
    result = subprocess.run(['sudo', '-n', '-iu', owner, 'lh', 'connector', *args],
                            capture_output=True, text=True, timeout=60, check=False)
    if result.returncode:
        raise ValueError(f'lh connector {args[0]} failed (exit {result.returncode})')
    try:
        return json.loads(result.stdout)
    except ValueError:
        raise ValueError(f'lh connector {args[0]} did not return JSON') from None


def read_connector(owner, connector_id):
    matches = [c for c in lh(owner, 'list', '--json', 'id,identifier,isEnabled,tools')
               if c['identifier'] == 'slides']
    if len(matches) != 1 or matches[0]['id'] != connector_id or matches[0]['isEnabled'] is not True:
        raise ValueError('expected exactly one enabled Slides connector with the configured ID')
    return matches[0]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--refresh', action='store_true', help='Refresh each verified connector before comparing schemas')
    args = parser.parse_args()
    operations = compile_contract(json.loads((ROOT / 'mcp-adapter/openapi.json').read_text()))
    failed = False
    for owner, connector_id, writes in TARGETS:
        try:
            connector = read_connector(owner, connector_id)
            if args.refresh:
                lh(owner, 'refresh', connector_id, '--json')
                connector = read_connector(owner, connector_id)
            check_catalogue(connector['tools'], operations, writes)
            print(f'{owner}: {len(connector["tools"])} tools match')
        except (ValueError, KeyError, TypeError, subprocess.TimeoutExpired) as exc:
            message = str(exc) if isinstance(exc, ValueError) else 'unexpected connector data or request timeout'
            print(f'{owner}: {message}', file=sys.stderr)
            failed = True
    return int(failed)


if __name__ == '__main__':
    sys.exit(main())
