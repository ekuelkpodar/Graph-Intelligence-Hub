/**
 * Cloudflare Worker: serves the static site from ASSETS and handles /api/*.
 *  - POST /api/newsletter            → D1 (subscribers)
 *  - GET  /api/v1/entities[?type=]   → list
 *  - GET  /api/v1/entities/:id       → entity + edges
 *  - GET  /api/v1/neighbors/:id      → 1-hop neighbourhood
 *  - GET  /api/v1/search?q=          → name/summary substring search
 *  - GET  /api/v1/path?from=&to=     → shortest undirected path
 * The API reads the build-time export /data/graph.json, so it never drifts from the site.
 */

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
}

interface Node { id: string; type: string; name: string; summary: string; url: string; lifecycle: string; verification: string }
interface Edge { source: string; target: string; type: string; note?: string }
interface Graph { nodes: Node[]; edges: Edge[] }

let cache: { graph: Graph; byId: Map<string, Node>; adj: Map<string, Edge[]> } | null = null;

async function loadGraph(env: Env, origin: string) {
  if (cache) return cache;
  const res = await env.ASSETS.fetch(new Request(`${origin}/data/graph.json`));
  if (!res.ok) throw new Error(`graph.json unavailable (${res.status})`);
  const graph = (await res.json()) as Graph;
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const adj = new Map<string, Edge[]>();
  for (const e of graph.edges) {
    (adj.get(e.source) ?? adj.set(e.source, []).get(e.source)!).push(e);
    (adj.get(e.target) ?? adj.set(e.target, []).get(e.target)!).push(e);
  }
  cache = { graph, byId, adj };
  return cache;
}

const json = (data: unknown, status = 200, extra: HeadersInit = {}) =>
  new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'cache-control': status === 200 ? 'public, max-age=300' : 'no-store',
      ...extra,
    },
  });

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

async function newsletter(req: Request, env: Env): Promise<Response> {
  const wantsJson = (req.headers.get('accept') ?? '').includes('application/json');
  const origin = new URL(req.url).origin;
  const reply = (ok: boolean, error?: string, status = ok ? 200 : 400) =>
    wantsJson ? json(ok ? { ok } : { ok, error }, status) : Response.redirect(`${origin}/newsletter?status=${ok ? 'ok' : 'error'}`, 303);

  let body: Record<string, unknown> = {};
  const ct = req.headers.get('content-type') ?? '';
  try {
    body = ct.includes('application/json') ? await req.json() : Object.fromEntries(await req.formData());
  } catch {
    return reply(false, 'Invalid request body.');
  }
  if (body.website) return reply(true); // honeypot: pretend success for bots
  const email = String(body.email ?? '').trim().toLowerCase();
  if (email.length > 254 || !EMAIL_RE.test(email)) return reply(false, 'Please enter a valid email address.');

  try {
    await env.DB.prepare(
      "INSERT INTO subscribers (email, status, created_at) VALUES (?1, 'pending', ?2) ON CONFLICT(email) DO NOTHING",
    )
      .bind(email, new Date().toISOString())
      .run();
  } catch (err) {
    console.error('newsletter insert failed', err);
    return reply(false, 'Could not save your subscription. Please try again later.', 500);
  }
  return reply(true);
}

async function api(url: URL, env: Env): Promise<Response> {
  const { graph, byId, adj } = await loadGraph(env, url.origin);
  const parts = url.pathname.replace(/^\/api\/v1\/?/, '').split('/').filter(Boolean);
  const absolute = (n: Node) => ({ ...n, url: `${url.origin}${n.url}` });

  if (parts[0] === 'entities' && parts.length === 1) {
    const type = url.searchParams.get('type');
    const nodes = graph.nodes.filter((n) => !type || n.type === type);
    return json({ count: nodes.length, entities: nodes.map(absolute) });
  }
  if ((parts[0] === 'entities' || parts[0] === 'neighbors') && parts.length === 2) {
    const node = byId.get(parts[1]);
    if (!node) return json({ error: `No entity with id "${parts[1]}"` }, 404);
    const edges = adj.get(node.id) ?? [];
    if (parts[0] === 'entities') {
      return json({
        ...absolute(node),
        out: edges.filter((e) => e.source === node.id),
        in: edges.filter((e) => e.target === node.id),
      });
    }
    const ids = [...new Set(edges.map((e) => (e.source === node.id ? e.target : e.source)))];
    return json({ id: node.id, neighbors: ids.map((id) => absolute(byId.get(id)!)), edges });
  }
  if (parts[0] === 'search') {
    const q = (url.searchParams.get('q') ?? '').trim().toLowerCase();
    if (q.length < 2) return json({ error: 'Use ?q= with at least 2 characters' }, 400);
    const score = (n: Node) => (n.name.toLowerCase() === q ? 3 : n.name.toLowerCase().includes(q) ? 2 : n.summary.toLowerCase().includes(q) ? 1 : 0);
    const hits = graph.nodes.map((n) => ({ n, s: score(n) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 25);
    return json({ query: q, results: hits.map((h) => absolute(h.n)) });
  }
  if (parts[0] === 'path') {
    const from = url.searchParams.get('from') ?? '';
    const to = url.searchParams.get('to') ?? '';
    if (!byId.has(from) || !byId.has(to)) return json({ error: 'Unknown from/to id' }, 404);
    const prev = new Map<string, Edge | null>([[from, null]]);
    const queue = [from];
    while (queue.length && !prev.has(to)) {
      const cur = queue.shift()!;
      for (const e of adj.get(cur) ?? []) {
        const next = e.source === cur ? e.target : e.source;
        if (!prev.has(next)) { prev.set(next, e); queue.push(next); }
      }
    }
    if (!prev.has(to)) return json({ from, to, path: null });
    const path: Node[] = [];
    const edges: Edge[] = [];
    for (let c = to; ; ) {
      path.unshift(absolute(byId.get(c)!));
      const e = prev.get(c);
      if (!e) break;
      edges.unshift(e);
      c = e.source === c ? e.target : e.source;
    }
    return json({ from, to, length: edges.length, path, edges });
  }
  return json({ error: 'Not found', endpoints: ['/api/v1/entities', '/api/v1/entities/:id', '/api/v1/neighbors/:id', '/api/v1/search?q=', '/api/v1/path?from=&to='] }, 404);
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    try {
      if (url.pathname === '/api/newsletter') {
        if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405, { allow: 'POST' });
        return await newsletter(req, env);
      }
      if (url.pathname.startsWith('/api/v1')) {
        if (req.method !== 'GET' && req.method !== 'HEAD') return json({ error: 'Method not allowed' }, 405, { allow: 'GET' });
        return await api(url, env);
      }
    } catch (err) {
      console.error(err);
      return json({ error: 'Internal error' }, 500);
    }
    return env.ASSETS.fetch(req);
  },
} satisfies ExportedHandler<Env>;
