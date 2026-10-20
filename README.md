# Edge Guard

A sliding-window rate limiter for small Node.js HTTP services. It applies per-client limits, returns 429 with `Retry-After`, and exposes remaining capacity in response headers.

```sh
npm start
curl http://localhost:3000/health
npm test
```

The default server permits 30 requests per minute per remote address. For deployments behind a proxy, pass a trusted client identifier to `rateLimit`; do not trust arbitrary forwarded headers. The included storage is process-local, so distributed deployments should replace it with a shared store.

## Route policies

`PolicyGuard` applies separate limits by route and method, counts accepted and blocked requests, and sweeps old keys. The included server limits `/api` and `/health` separately and exposes counters at `/metrics`.

Forwarded client IPs are ignored by default. Set `trustProxy` only when every request comes through a trusted proxy that overwrites the forwarded header. For multiple server instances, put the sliding-window state in a shared store.

Set `RULES_FILE=./rules.json` to load route limits from JSON when the service starts. Each rule has a path prefix, request limit, and window length in milliseconds. More specific prefixes take precedence. Invalid or duplicate rules fail fast during startup.

Historical commit dates in this repository were reconstructed in 2026 for a portfolio timeline. The repository and implementation were created in 2026.
