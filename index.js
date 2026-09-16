export class SlidingWindowLimiter {
  constructor({ limit = 60, windowMs = 60_000, now = Date.now } = {}) {
    if (!Number.isInteger(limit) || limit < 1 || !Number.isInteger(windowMs) || windowMs < 1) throw new RangeError('limit and windowMs must be positive integers');
    this.limit = limit;
    this.windowMs = windowMs;
    this.now = now;
    this.events = new Map();
  }

  check(key) {
    const time = this.now();
    const cutoff = time - this.windowMs;
    const active = (this.events.get(key) ?? []).filter(stamp => stamp > cutoff);
    if (active.length >= this.limit) {
      this.events.set(key, active);
      return { allowed: false, remaining: 0, retryAfterMs: Math.max(1, active[0] + this.windowMs - time) };
    }
    active.push(time);
    this.events.set(key, active);
    return { allowed: true, remaining: this.limit - active.length, retryAfterMs: 0 };
  }

  sweep() {
    const cutoff = this.now() - this.windowMs;
    for (const [key, stamps] of this.events) {
      const active = stamps.filter(stamp => stamp > cutoff);
      if (active.length) this.events.set(key, active);
      else this.events.delete(key);
    }
  }
}

export function rateLimit(limiter, handler, keyOf = req => req.socket.remoteAddress ?? 'unknown') {
  return (req, res) => {
    const result = limiter.check(keyOf(req));
    res.setHeader('X-RateLimit-Limit', String(limiter.limit));
    res.setHeader('X-RateLimit-Remaining', String(result.remaining));
    if (!result.allowed) {
      res.writeHead(429, { 'Content-Type': 'application/json', 'Retry-After': String(Math.ceil(result.retryAfterMs / 1000)) });
      res.end(JSON.stringify({ error: 'rate limit exceeded' }));
      return;
    }
    handler(req, res);
  };
}
