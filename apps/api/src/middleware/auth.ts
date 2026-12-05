import { createMiddleware } from 'hono/factory';
import { createRemoteJWKSet, decodeJwt, decodeProtectedHeader, jwtVerify } from 'jose';
import type { AppEnv } from '../env';
const keysets = new Map<string, ReturnType<typeof createRemoteJWKSet>>();
export const authenticate = createMiddleware<AppEnv>(async (c, next) => {
  const token = c.req.header('Authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return c.json({ error: 'Authentication required' }, 401);
  if (!c.env.SUPABASE_URL) return c.json({ error: 'Authentication is not configured' }, 503);
  try {
    const issuer = `${c.env.SUPABASE_URL.replace(/\/$/, '')}/auth/v1`;
    // Decoding is only preflight validation, never proof of authenticity.
    const { alg } = decodeProtectedHeader(token);
    if (alg === 'HS256') {
      if (!c.env.SUPABASE_ANON_KEY) return c.json({ error: 'Legacy token verification is not configured' }, 503);
      const claims = decodeJwt(token);
      const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
      if (claims.iss !== issuer || !audience.includes('authenticated') || !claims.sub || typeof claims.exp !== 'number' || claims.exp <= Date.now() / 1000) {
        return c.json({ error: 'Invalid access token' }, 401);
      }
      // HS256 keys are not published in JWKS. Supabase verifies the signature
      // and session; the API never receives or stores the project's JWT secret.
      let response: Response;
      try {
        response = await fetch(`${issuer}/user`, {
          headers: { apikey: c.env.SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` },
          signal: AbortSignal.timeout(10000),
          redirect: 'manual',
        });
      } catch { return c.json({ error: 'Authentication service is unavailable' }, 503); }
      if ((response.status >= 300 && response.status < 400) || response.status >= 500 || response.status === 429) return c.json({ error: 'Authentication service is unavailable' }, 503);
      if (!response.ok) return c.json({ error: 'Invalid access token' }, 401);
      const user = await response.json() as { id?: string };
      if (typeof user.id !== 'string' || user.id !== claims.sub) return c.json({ error: 'Invalid access token' }, 401);
      c.set('userId', user.id);
    } else {
      if (alg !== 'ES256' && alg !== 'RS256') return c.json({ error: 'Invalid access token' }, 401);
      let keys = keysets.get(issuer);
      if (!keys) { keys = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`)); keysets.set(issuer, keys); }
      const { payload } = await jwtVerify(token, keys, { issuer, audience: 'authenticated', algorithms: ['ES256', 'RS256'], requiredClaims: ['sub', 'exp'] });
      if (!payload.sub) return c.json({ error: 'Invalid access token' }, 401);
      c.set('userId', payload.sub);
    }
  } catch { return c.json({ error: 'Invalid access token' }, 401); }
  await next();
});
