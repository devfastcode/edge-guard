import test from 'node:test';
import assert from 'node:assert/strict';
import { PolicyGuard } from './policy.js';

const request = (url, address = '127.0.0.1', headers = {}) => ({ method: 'GET', url, socket: { remoteAddress: address }, headers });

test('applies path rules and tracks blocked traffic', () => {
  let time = 0;
  const guard = new PolicyGuard([{ prefix: '/api', limit: 1, windowMs: 100 }], { now: () => time });
  assert.equal(guard.check(request('/api/items')).allowed, true);
  assert.equal(guard.check(request('/api/items')).allowed, false);
  assert.equal(guard.check(request('/health')).allowed, true);
  assert.deepEqual(guard.metrics, { allowed: 1, blocked: 1 });
  time = 101;
  assert.equal(guard.check(request('/api/items')).allowed, true);
});

test('only trusts forwarded IPs when configured', () => {
  const req = request('/api', 'proxy', { 'x-forwarded-for': 'client, proxy' });
  const rules = [{ prefix: '/api', limit: 1, windowMs: 100 }];
  assert.equal(new PolicyGuard(rules).key(req), 'proxy');
  assert.equal(new PolicyGuard(rules, { trustProxy: true }).key(req), 'client');
});
