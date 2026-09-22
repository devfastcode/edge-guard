import { SlidingWindowLimiter } from './index.js';

export class PolicyGuard {
  constructor(rules, { now = Date.now, trustProxy = false } = {}) {
    if (!Array.isArray(rules) || !rules.length) throw new TypeError('at least one rule is required');
    this.rules = rules.map(rule => ({
      ...rule,
      limiter: new SlidingWindowLimiter({ limit: rule.limit, windowMs: rule.windowMs, now })
    }));
    this.trustProxy = trustProxy;
    this.metrics = { allowed: 0, blocked: 0 };
  }

  match(method, pathname) {
    return this.rules
      .filter(rule => (!rule.method || rule.method === method) && pathname.startsWith(rule.prefix))
      .sort((a, b) => b.prefix.length - a.prefix.length)[0];
  }

  key(req) {
    if (this.trustProxy) {
      const forwarded = req.headers['x-forwarded-for']?.split(',')[0].trim();
      if (forwarded) return forwarded;
    }
    return req.socket.remoteAddress ?? 'unknown';
  }

  check(req) {
    const url = new URL(req.url, 'http://localhost');
    const rule = this.match(req.method, url.pathname);
    if (!rule) return { allowed: true, remaining: null, retryAfterMs: 0, rule: null };
    const result = rule.limiter.check(this.key(req));
    this.metrics[result.allowed ? 'allowed' : 'blocked']++;
    return { ...result, rule: rule.prefix, limit: rule.limit };
  }

  wrap(handler) {
    return (req, res) => {
      const result = this.check(req);
      if (result.rule) {
        res.setHeader('X-RateLimit-Limit', String(result.limit));
        res.setHeader('X-RateLimit-Remaining', String(result.remaining));
      }
      if (!result.allowed) {
        res.writeHead(429, { 'Content-Type': 'application/json', 'Retry-After': String(Math.ceil(result.retryAfterMs / 1000)) });
        res.end(JSON.stringify({ error: 'rate limit exceeded', rule: result.rule }));
        return;
      }
      handler(req, res);
    };
  }

  sweep() {
    for (const rule of this.rules) rule.limiter.sweep();
  }
}
