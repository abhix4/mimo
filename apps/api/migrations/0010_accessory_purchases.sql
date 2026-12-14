CREATE TABLE accessory_purchases (
  user_id TEXT NOT NULL,
  accessory TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price > 0),
  purchased_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, accessory)
);
