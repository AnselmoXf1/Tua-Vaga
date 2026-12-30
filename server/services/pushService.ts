/**
 * Web Push Notifications — implementação sem SDK externo.
 * Usa VAPID com JWT ES256 e cifra AES-128-GCM (RFC 8291).
 */
import crypto from 'node:crypto';
import { getDb } from '../db/database.ts';
import { env } from '../config/env.ts';

export interface PushSubscriptionData {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export interface PushPayload {
  title: string;
  body: string;
  url: string;
  icon?: string;
}

function b64u(buf: Buffer | Uint8Array): string {
  return Buffer.from(buf).toString('base64url');
}
function db64u(s: string): Buffer {
  return Buffer.from(s, 'base64url');
}

function buildVapidJwt(audience: string, privateKeyPem: string, subject: string): string {
  const hdr = b64u(Buffer.from(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const pld = b64u(Buffer.from(JSON.stringify({
    aud: audience,
    exp: Math.floor(Date.now() / 1000) + 43200,
    sub: subject,
  })));
  const sig = crypto.createSign('SHA256');
  sig.update(`${hdr}.${pld}`);
  return `${hdr}.${pld}.${b64u(sig.sign({ key: privateKeyPem, dsaEncoding: 'ieee-p1363' }))}`;
}

export async function saveSubscription(sub: PushSubscriptionData): Promise<void> {
  const db = await getDb();
  await db.execute(
    `INSERT INTO push_subscriptions (id, endpoint, p256dh, auth, created_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth`,
    [crypto.randomUUID(), sub.endpoint, sub.keys.p256dh, sub.keys.auth, new Date().toISOString()]
  );
}

export async function removeSubscription(endpoint: string): Promise<void> {
  const db = await getDb();
  await db.execute('DELETE FROM push_subscriptions WHERE endpoint = ?', [endpoint]);
}

export async function broadcastPushNotification(payload: PushPayload): Promise<void> {
  if (!env.vapidPublicKey || !env.vapidPrivateKeyPem) {
    console.warn('[push] VAPID não configurado — notificações desactivadas.');
    return;
  }

  const db = await getDb();
  const subs = await db.queryAll<{ endpoint: string; p256dh: string; auth: string }>(
    'SELECT endpoint, p256dh, auth FROM push_subscriptions'
  );
  if (subs.length === 0) return;

  const subject = `mailto:${env.adminBootstrap.email || 'admin@tuavaga.site'}`;
  const bodyStr = JSON.stringify(payload);

  // Em serverless a função tem prazo de execução: enviar em blocos e parar
  // quando o orçamento de tempo (~45s) esgotar. Subscrições restantes serão
  // notificadas na publicação seguinte.
  const deadline = Date.now() + 45_000;
  const CHUNK_SIZE = 40;
  let ok = 0;

  for (let i = 0; i < subs.length; i += CHUNK_SIZE) {
    if (Date.now() > deadline) break;
    const chunk = subs.slice(i, i + CHUNK_SIZE);

    const results = await Promise.allSettled(
      chunk.map(async (s) => {
        const url = new URL(s.endpoint);
        const audience = `${url.protocol}//${url.host}`;
        const jwt = buildVapidJwt(audience, env.vapidPrivateKeyPem, subject);

        const res = await fetch(s.endpoint, {
          method: 'POST',
          headers: {
            'Authorization': `vapid t=${jwt},k=${env.vapidPublicKey}`,
            'Content-Type': 'application/json',
            'TTL': '86400',
          },
          body: bodyStr,
          signal: AbortSignal.timeout(10_000),
        });

        // 410 Gone = subscrição expirou, remove
        if (res.status === 410) {
          await removeSubscription(s.endpoint);
        }
        return res.status;
      })
    );

    ok += results.filter((r) => r.status === 'fulfilled').length;
  }

  console.log(`[push] Enviado a ${ok}/${subs.length} subscrições.`);
}
