import assert from 'node:assert/strict';
import { test } from 'node:test';

import { workingTreeMayDrift } from './diff-context.mjs';

const repo = ({ head = 'h1', commits = {}, status = '' }) => (args) => {
  if (args[0] === 'status') return status;
  if (args[0] === 'rev-parse') return `${args[1] === 'HEAD' ? head : commits[args[1]] ?? args[1]}\n`;
  throw new Error(`unexpected git ${args.join(' ')}`);
};

test('a commit review warns when the commit is not HEAD or the tree is dirty', () => {
  const head = { kind: 'commit', commit: 'HEAD~0' };
  assert.equal(workingTreeMayDrift(head, repo({ commits: { 'HEAD~0': 'h1' } })), false);
  assert.equal(workingTreeMayDrift(head, repo({ commits: { 'HEAD~0': 'h1' }, status: ' M a.txt\n' })), true);
  assert.equal(workingTreeMayDrift({ kind: 'commit', commit: 'old' }, repo({ commits: { old: 'h0' } })), true);
});

test('a branch or uncommitted review warns only on a dirty tree', () => {
  assert.equal(workingTreeMayDrift({ kind: 'base' }, repo({})), false);
  assert.equal(workingTreeMayDrift({ kind: 'base' }, repo({ status: '?? new.txt\n' })), true);
  assert.equal(workingTreeMayDrift({ kind: 'uncommitted' }, repo({ status: ' M a.txt\n' })), true);
});
