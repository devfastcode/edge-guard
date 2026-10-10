import test from 'node:test';
import assert from 'node:assert/strict';
import { validateRules } from './config.js';
import { PolicyGuard } from './policy.js';

test('rejects invalid and duplicate policies', () => {
  assert.throws(() => validateRules([{ prefix: '/api', limit: 0, windowMs: 100 }]), /limit/);
  assert.throws(() => validateRules([{ prefix: '/api', limit: 1, windowMs: 100 }, { prefix: '/api', limit: 2, windowMs: 100 }]), /duplicate/);
});

test('more specific route wins regardless of config order', () => {
  const guard = new PolicyGuard([{ prefix: '/api', limit: 10, windowMs: 100 }, { prefix: '/api/login', limit: 1, windowMs: 100 }]);
  assert.equal(guard.match('POST', '/api/login').limit, 1);
});
