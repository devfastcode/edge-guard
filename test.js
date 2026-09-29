import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { SlidingWindowLimiter, rateLimit } from './index.js';

test('limits each key independently and resets after the window', () => {
  let time = 0;
  const limiter = new SlidingWindowLimiter({ limit: 2, windowMs: 100, now: () => time });
  assert.equal(limiter.check('a').allowed, true);
  assert.equal(limiter.check('a').allowed, true);
  assert.equal(limiter.check('a').retryAfterMs, 100);
  assert.equal(limiter.check('b').allowed, true);
  time = 101;
  assert.equal(limiter.check('a').allowed, true);
  limiter.sweep();
  assert.equal(limiter.events.has('b'), false);
});

test('middleware returns 429 and rate-limit headers', async () => {
  const limiter = new SlidingWindowLimiter({ limit: 1 });
  const server = createServer(rateLimit(limiter, (_req, res) => res.end('ok'), () => 'client'));
  server.listen(0);
  await once(server, 'listening');
  try {
    const url = `http://127.0.0.1:${server.address().port}/`;
    assert.equal((await fetch(url)).status, 200);
    const blocked = await fetch(url);
    assert.equal(blocked.status, 429);
    assert.equal(blocked.headers.get('x-ratelimit-remaining'), '0');
  } finally { server.close(); }
});
