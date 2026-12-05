import { Hono } from 'hono';
import { SignJWT } from 'jose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { authenticate } from '../src/middleware/auth';
import type { AppEnv, Bindings } from '../src/env';
const bindings = { SUPABASE_URL: 'https://auth-test.supabase.co', SUPABASE_ANON_KEY: 'test-public-key' } as Bindings;
const app = new Hono<AppEnv>();
app.use('*', authenticate);
app.get('/', c => c.json({ id: c.get('userId') }));
const signingKey = new TextEncoder().encode('test-secret-for-authentication-tests-only');
async function token(overrides: { issuer?: string; expiry?: string; audience?: string } = {}) {
  return new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject('verified-user')
    .setIssuer(overrides.issuer ?? `${bindings.SUPABASE_URL}/auth/v1`)
    .setAudience(overrides.audience ?? 'authenticated').setExpirationTime(overrides.expiry ?? '5m').sign(signingKey);
}
async function request(jwt: string, env = bindings) { return app.request('/', { headers: { Authorization: `Bearer ${jwt}` } }, env); }
afterEach(() => vi.restoreAllMocks());
describe('legacy Supabase verification', () => {
  it('uses only the identity returned by the configured Auth server', async () => {
    const jwt = await token();
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ id: 'verified-user' }));
    const response = await request(jwt);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: 'verified-user' });
    expect(fetch).toHaveBeenCalledWith(`${bindings.SUPABASE_URL}/auth/v1/user`, expect.objectContaining({ headers: { apikey: 'test-public-key', Authorization: `Bearer ${jwt}` }, redirect: 'manual' }));
  });
  it('rejects a token when Supabase rejects its signature or session', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ error: 'Invalid JWT' }, { status: 401 }));
    expect((await request(await token())).status).toBe(401);
  });
  it('rejects mismatched returned identities', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ id: 'different-user' }));
    expect((await request(await token())).status).toBe(401);
  });
  it.each([{ expiry: '-1h' }, { issuer: 'https://other.supabase.co/auth/v1' }, { audience: 'other-app' }])('rejects invalid claims before contacting Auth', async overrides => {
    const fetch = vi.spyOn(globalThis, 'fetch');
    expect((await request(await token(overrides))).status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });
  it('reports missing legacy verification configuration', async () => {
    const response = await request(await token(), { ...bindings, SUPABASE_ANON_KEY: undefined });
    expect(response.status).toBe(503);
  });
  it('reports Auth service failures without accepting the token', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network failure'));
    const response = await request(await token());
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'Authentication service is unavailable' });
  });
});

describe('Auth endpoint redirects', () => {
  it('does not follow redirects or accept a redirect as authentication', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 302, headers: { Location: 'https://another-host.example' } }));
    const response = await request(await token());
    expect(response.status).toBe(503);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ redirect: 'manual' }));
  });
});
