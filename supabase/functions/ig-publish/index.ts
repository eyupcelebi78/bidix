import { createClient } from 'npm:@supabase/supabase-js@2';

// Called by pg_cron. Authenticated by the x-cron-secret header (kept in Vault).
// Publishes only rows whose status is 'approved' and whose time has come.
// Supports single images, carousels (2–10 JPEG images) and Reels (with an optional custom cover).
const API = 'https://graph.facebook.com/v26.0';
const USERNAME = 'bidix.app';
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } });

async function meta(path: string, token: string, body?: Record<string, string>) {
  const r = await fetch(`${API}/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${token}` },
    body: body ? new URLSearchParams(body) : undefined,
    signal: AbortSignal.timeout(30000),
  });
  const d = await r.json();
  if (d.error) throw new Error(`Meta ${d.error.code}: ${d.error.message}`);
  return d;
}

const set = async (id: string, v: Record<string, unknown>) => {
  const { error } = await db.from('ig_posts').update({ ...v, updated_at: new Date().toISOString() }).eq('id', id);
  if (error) throw new Error(`DB: ${error.message}`);
};
const msg = (e: unknown) => (e instanceof Error ? e.message : 'unknown').slice(0, 500);

type Post = { id: string; media_type: string; media_url: string; media_urls: string[] | null; cover_url: string | null; caption: string };

async function createContainer(ig: string, token: string, p: Post): Promise<string> {
  if (p.media_type === 'REELS') {
    const body: Record<string, string> = { media_type: 'REELS', video_url: p.media_url, caption: p.caption };
    if (p.cover_url) body.cover_url = p.cover_url;
    return (await meta(`${ig}/media`, token, body)).id;
  }
  if (p.media_type === 'CAROUSEL') {
    const urls = (p.media_urls ?? []).slice(0, 10);
    if (urls.length < 2) throw new Error('Carousel needs 2–10 images');
    const children: string[] = [];
    for (const url of urls) {
      children.push((await meta(`${ig}/media`, token, { image_url: url, is_carousel_item: 'true' })).id);
    }
    return (await meta(`${ig}/media`, token, { media_type: 'CAROUSEL', children: children.join(','), caption: p.caption })).id;
  }
  return (await meta(`${ig}/media`, token, { image_url: p.media_url, caption: p.caption })).id;
}

Deno.serve(async (req) => {
  const { data: allowed } = await db.rpc('ig_check_cron', { p_secret: req.headers.get('x-cron-secret') ?? '' });
  if (allowed !== true) return json({ error: 'unauthorized' }, 401);
  const token = Deno.env.get('IG_ACCESS_TOKEN')?.trim();
  if (!token) return json({ error: 'secret_missing' }, 500);

  try {
    const accts = await meta('me/assigned_instagram_accounts?fields=id,username', token);
    const ig = (accts.data ?? []).find((a: { username: string }) => a.username === USERNAME)?.id;
    if (!ig) return json({ error: 'account_not_found' }, 500);

    const { data: pending, error: e1 } = await db.from('ig_posts').select('*').eq('status', 'processing').limit(5);
    if (e1) throw new Error(e1.message);
    let published = 0;
    for (const p of pending ?? []) {
      try {
        const s = await meta(`${p.container_id}?fields=status_code`, token);
        if (s.status_code === 'ERROR' || s.status_code === 'EXPIRED') {
          await set(p.id, { status: 'failed', error: `Container ${s.status_code}` });
          continue;
        }
        if (s.status_code !== 'FINISHED') continue;
      } catch (e) {
        console.error('status check', msg(e)); // retried on the next run
        continue;
      }
      // Only one run can win this transition, so a post is never published twice.
      const { data: won } = await db.from('ig_posts').update({ status: 'publishing', updated_at: new Date().toISOString() })
        .eq('id', p.id).eq('status', 'processing').select('id');
      if (!won?.length) continue;
      try {
        const r = await meta(`${ig}/media_publish`, token, { creation_id: p.container_id });
        await set(p.id, { status: 'published', media_id: r.id, published_at: new Date().toISOString(), error: null });
        published++;
      } catch (e) {
        await set(p.id, { status: 'failed', error: `${msg(e)} (check Instagram before retrying)` });
      }
    }

    const { data: due, error: e2 } = await db.rpc('ig_claim_due');
    if (e2) throw new Error(e2.message);
    for (const p of due ?? []) {
      try {
        const container = await createContainer(ig, token, p as Post);
        await set(p.id, { status: 'processing', container_id: container, error: null });
      } catch (e) {
        await set(p.id, { status: 'failed', error: msg(e) });
      }
    }
    return json({ ok: true, started: due?.length ?? 0, published });
  } catch (e) {
    console.error(msg(e));
    return json({ error: 'run_failed' }, 500);
  }
});
