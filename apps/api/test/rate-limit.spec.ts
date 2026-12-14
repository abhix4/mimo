import { env } from 'cloudflare:test';
import { SignJWT } from 'jose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/index';
import type { Bindings } from '../src/env';

const signingKey = new TextEncoder().encode('rate-limiting-test-signing-key-only');
afterEach(() => vi.restoreAllMocks());

async function setup() {
  const userId = crypto.randomUUID();
  const token = await new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject(userId)
    .setIssuer(`${env.SUPABASE_URL}/auth/v1`).setAudience('authenticated')
    .setExpirationTime('5m').sign(signingKey);
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ id: userId }));
  const run = vi.fn();
  const prepare = vi.fn();
  const bindings = {
    ...env, SUPABASE_ANON_KEY: 'test-public-key', AI: { run }, DB: { prepare },
  } as unknown as Bindings;
  const request = (path: string, method = 'POST') => app.request(path, {
    method,
    headers: { Authorization: `Bearer ${token}`, Origin: env.WEB_ORIGIN, 'Content-Type': 'application/json' },
    // Invalid input exercises real routing and limiting without modifying data.
    ...(method === 'POST' ? { body: '{}' } : {}),
  }, bindings);
  return { userId, bindings, request, run, prepare };
}

describe('authenticated rate limiting', () => {
  it('shares the chat allowance across aliases and conversation IDs, before database or AI work', async () => {
    const { request, run, prepare } = await setup();
    const paths = ['/chat', '/api/chat', `/api/conversations/${crypto.randomUUID()}/messages`];
    for (let index = 0; index < 10; index++) {
      expect((await request(paths[index % paths.length])).status).toBe(400);
    }
    const response = await request(`/api/conversations/${crypto.randomUUID()}/messages`);
    expect(response.status).toBe(429);
    expect(response.headers.get('Retry-After')).toBe('60');
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe(env.WEB_ORIGIN);
    expect(response.headers.get('Access-Control-Expose-Headers')).toContain('Retry-After');
    expect(await response.json()).toEqual({ error: 'Too many messages. Please try again in a minute.' });
    expect(run).not.toHaveBeenCalled();
    expect(prepare).not.toHaveBeenCalled();
    // Exhausting chat still permits non-chat requests.
    expect((await request('/api/thoughts')).status).toBe(400);
  });

  it('shares the general API allowance with legacy journal routes', async () => {
    const { request, run, prepare } = await setup();
    for (let index = 0; index < 120; index++) {
      expect((await request(index % 2 ? '/thoughts/add' : '/api/thoughts')).status).toBe(400);
    }
    const response = await request('/api/chat');
    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ error: 'Too many requests. Please try again in a minute.' });
    expect(response.headers.get('Retry-After')).toBe('60');
    expect(run).not.toHaveBeenCalled();
    expect(prepare).not.toHaveBeenCalled();
  });

  it('keeps different authenticated users independent', async () => {
    const first = await setup();
    for (let index = 0; index < 10; index++) await first.request('/api/chat');
    expect((await first.request('/api/chat')).status).toBe(429);
    const second = await setup();
    expect((await second.request('/api/chat')).status).toBe(400);
  });

  it('does not charge chat reads or other conversation operations to the chat allowance', async () => {
    const { bindings, request, userId } = await setup();
    const limit = vi.fn().mockResolvedValue({ success: true });
    bindings.API_RATE_LIMITER = { limit };
    bindings.CHAT_RATE_LIMITER = { limit: vi.fn().mockResolvedValue({ success: false }) };
    expect((await request('/api/conversations')).status).toBe(400);
    expect((await request('/api/chat', 'GET')).status).toBe(404);
    expect(bindings.CHAT_RATE_LIMITER.limit).not.toHaveBeenCalled();
    expect(limit).toHaveBeenCalledWith({ key: userId });
  });

  it('requires authentication before checking allowances', async () => {
    const { bindings } = await setup();
    const limit = vi.fn().mockResolvedValue({ success: false });
    bindings.API_RATE_LIMITER = { limit };
    for (const path of ['/api/chat', '/chat', '/thoughts/add']) {
      expect((await app.request(path, { method: 'POST', body: '{}' }, bindings)).status).toBe(401);
    }
    expect(limit).not.toHaveBeenCalled();
  });

  it('exempts health checks and browser preflight requests', async () => {
    const { bindings } = await setup();
    const limit = vi.fn().mockResolvedValue({ success: false });
    bindings.API_RATE_LIMITER = { limit };
    expect((await app.request('/health', {}, bindings)).status).toBe(200);
    const response = await app.request('/api/chat', {
      method: 'OPTIONS', headers: { Origin: env.WEB_ORIGIN, 'Access-Control-Request-Method': 'POST' },
    }, bindings);
    expect(response.status).toBe(204);
    expect(limit).not.toHaveBeenCalled();
  });

  it('does not proceed to a handler if the limiter fails', async () => {
    const { bindings, request, run, prepare } = await setup();
    bindings.API_RATE_LIMITER = { limit: vi.fn().mockRejectedValue(new Error('Unavailable')) };
    const response = await request('/api/chat');
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'Internal server error' });
    expect(run).not.toHaveBeenCalled();
    expect(prepare).not.toHaveBeenCalled();
  });
});
