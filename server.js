import { createServer } from 'node:http';
import { PolicyGuard } from './policy.js';
import { loadRules } from './config.js';

const defaults = [
  { prefix: '/api', limit: 30, windowMs: 60_000 },
  { prefix: '/health', limit: 120, windowMs: 60_000 }
];
const guard = new PolicyGuard(process.env.RULES_FILE ? await loadRules(process.env.RULES_FILE) : defaults);
const server = createServer(guard.wrap((req, res) => {
  if (req.url === '/metrics') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(guard.metrics));
    return;
  }
  if (req.url !== '/health') {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'not found' }));
    return;
  }
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ status: 'ok' }));
}));
setInterval(() => guard.sweep(), 60_000).unref();
const port = Number(process.env.PORT ?? 3000);
server.listen(port, '127.0.0.1', () => console.log(`Listening on http://127.0.0.1:${port}`));
