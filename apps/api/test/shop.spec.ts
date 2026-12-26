import { applyD1Migrations, env } from 'cloudflare:test';
import { Hono } from 'hono';
import { beforeAll, expect, it } from 'vitest';
import type { AppEnv, Bindings } from '../src/env';
import { rewardRoutes } from '../src/modules/rewards';
import { app } from '../src/index';
import { saveThought } from '../src/modules/thoughts/service';

beforeAll(() => applyD1Migrations(env.DB, env.TEST_MIGRATIONS));
function shop(user: string) {
  const router = new Hono<AppEnv>();
  router.use('*', async (c, next) => { c.set('userId', user); await next(); });
  router.route('/rewards', rewardRoutes);
  return {
    buy: (id: string) => router.request('/rewards/purchase', { method: 'POST', body: JSON.stringify({ id, price: 0 }) }, env),
    wallet: async () => (await router.request('/rewards', {}, env)).json(),
    earn: () => saveThought(env as unknown as Bindings, user, 'Journal entry'),
  };
}

it('requires sign-in and uses server prices and account ownership', async () => {
  expect((await app.request('/api/rewards/purchase', { method: 'POST' }, env)).status).toBe(401);
  const owner = shop('owner');
  expect((await owner.buy('unknown')).status).toBe(400);
  expect((await owner.buy('daisy')).status).toBe(409);
  await owner.earn();
  const responses = await Promise.all([owner.buy('daisy'), owner.buy('daisy')]);
  expect(responses.map(r => r.status)).toEqual([200, 200]);
  expect(await owner.wallet()).toEqual({ carrots: 0, owned: ['daisy'] });
  await owner.earn();
  await owner.buy('daisy');
  expect(await owner.wallet()).toEqual({ carrots: 5, owned: ['daisy'] });
  expect(await shop('other').wallet()).toEqual({ carrots: 0, owned: [] });
});

it('prevents spending the same carrots on two accessories', async () => {
  const owner = shop('race');
  await owner.earn();
  await owner.earn();
  const responses = await Promise.all([owner.buy('bow'), owner.buy('daisy')]);
  expect(responses.map(r => r.status).sort()).toEqual([200, 409]);
  expect([{ carrots: 0, owned: ['bow'] }, { carrots: 5, owned: ['daisy'] }]).toContainEqual(await owner.wallet());
});

it('unlocks Pip and Clover once per account at their server prices', async () => {
  const owner = shop('meadow');
  for (let i = 0; i < 8; i++) await owner.earn();
  const purchases = await Promise.all([owner.buy('pip'), owner.buy('pip')]);
  expect(purchases.map(response => response.status)).toEqual([200, 200]);
  expect(await owner.wallet()).toEqual({ carrots: 25, owned: ['pip'] });
  expect((await owner.buy('clover')).status).toBe(200);
  expect((await owner.buy('pip')).status).toBe(200);
  expect(await owner.wallet()).toEqual({ carrots: 0, owned: expect.arrayContaining(['pip', 'clover']) });
  expect(await shop('other-meadow').wallet()).toEqual({ carrots: 0, owned: [] });
});

it('checks the same balance for a friend and an accessory bought together', async () => {
  const owner = shop('shared-carrots');
  for (let i = 0; i < 3; i++) await owner.earn();
  expect((await owner.buy('clover')).status).toBe(409);
  const purchases = await Promise.all([owner.buy('pip'), owner.buy('crown')]);
  expect(purchases.map(response => response.status).sort()).toEqual([200, 409]);
  expect([{ carrots: 0, owned: ['pip'] }, { carrots: 0, owned: ['crown'] }]).toContainEqual(await owner.wallet());
});
