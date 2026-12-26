import { Hono } from 'hono';
import { accessories, meadowFriends, z, type ShopItemId } from '@wishper/contracts';
import type { AppEnv } from '../env';

// Friends and accessories share the same purchase ledger and carrot balance.
const catalog = [...accessories, ...meadowFriends];
const balance = `(SELECT COALESCE(SUM(carrots), 0) FROM journal_rewards WHERE user_id = ?1)
  - (SELECT COALESCE(SUM(price), 0) FROM accessory_purchases WHERE user_id = ?1)`;

async function rewards(db: D1Database, userId: string) {
  const [wallet, inventory] = await db.batch<{ carrots: number; accessory: ShopItemId }>([
    db.prepare(`SELECT ${balance} AS carrots`).bind(userId),
    db.prepare('SELECT accessory FROM accessory_purchases WHERE user_id = ?').bind(userId),
  ]);
  return { carrots: wallet.results[0].carrots, owned: inventory.results.map(row => row.accessory) };
}

export const rewardRoutes = new Hono<AppEnv>();
rewardRoutes.get('/', async c => c.json(await rewards(c.env.DB, c.get('userId'))));
rewardRoutes.post('/purchase', async c => {
  const { id } = z.object({ id: z.string() }).parse(await c.req.json());
  const item = catalog.find(entry => entry.id === id);
  if (!item) return c.json({ error: 'Unknown shop item' }, 400);
  const userId = c.get('userId');
  // Check funds in the write itself so simultaneous purchases cannot overspend.
  await c.env.DB.prepare(`INSERT INTO accessory_purchases (user_id, accessory, price, purchased_at)
    SELECT ?1, ?2, ?3, ?4 WHERE ${balance} >= ?3
    ON CONFLICT(user_id, accessory) DO NOTHING`)
    .bind(userId, item.id, item.price, Date.now()).run();
  const wallet = await rewards(c.env.DB, userId);
  return wallet.owned.includes(item.id) ? c.json(wallet) : c.json({ ...wallet, error: 'Not enough carrots' }, 409);
});
