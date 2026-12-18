import { earnPoints, rewards, tier } from './public/loyalty-rules.js';

// All changes run in the same SQLite transaction as the corresponding action.
export function loyaltyStore(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS loyalty_events(
    id INTEGER PRIMARY KEY,
    customer_id INTEGER NOT NULL REFERENCES customers(id),
    reservation_id INTEGER UNIQUE REFERENCES reservations(id),
    reward TEXT,
    points INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    fulfilled_at TEXT,
    CHECK((reservation_id IS NOT NULL AND reward IS NULL AND points>0)
       OR (reservation_id IS NULL AND reward IS NOT NULL AND points<0))
  );
  CREATE INDEX IF NOT EXISTS loyalty_by_customer ON loyalty_events(customer_id,id);`);
  const stats = db.prepare(`SELECT coalesce(sum(points),0) balance,
    coalesce(sum(CASE WHEN points>0 THEN points ELSE 0 END),0) earned,
    coalesce(max(id),0) revision FROM loyalty_events WHERE customer_id=?`);
  // An admin may book for a contact who has not activated an account yet.
  const credit = db.prepare(`INSERT INTO loyalty_events(customer_id,reservation_id,points,created_at)
    SELECT id,?,?,? FROM customers WHERE id=? AND contact_archived_at IS NULL
    AND password_hash IS NOT NULL AND password_salt IS NOT NULL
    ON CONFLICT(reservation_id) DO NOTHING`);
  const debit = db.prepare(`INSERT INTO loyalty_events(customer_id,reward,points,created_at)
    VALUES(?,?,?,?)`);
  const recent = db.prepare(`SELECT * FROM loyalty_events WHERE customer_id=?
    ORDER BY id DESC LIMIT 50`);
  const pending = db.prepare(`SELECT * FROM loyalty_events WHERE customer_id=?
    AND reward IS NOT NULL AND fulfilled_at IS NULL ORDER BY id DESC`);
  const fulfill = db.prepare(`UPDATE loyalty_events SET fulfilled_at=?
    WHERE id=? AND customer_id=? AND reward IS NOT NULL AND fulfilled_at IS NULL`);
  function summary(customer) {
    const totals = stats.get(customer);
    return { ...totals, tier: tier(totals.balance) };
  }
  function account(customer) {
    return { ...summary(customer), events: recent.all(customer), vouchers: pending.all(customer) };
  }
  return {
    summary,
    account,
    paid(booking, time) {
      if (!booking.customer_id || booking.guest_phone != null || booking.status !== 'confirmed') return;
      const pts = earnPoints(booking.total);
      if (pts > 0) credit.run(booking.id, pts, time, booking.customer_id);
    },
    redeem(customer, body) {
      const reward = rewards.find((r) => r.id === body.reward);
      if (!reward || body.confirm !== true) throw Error('Récompense ou confirmation invalide.');
      const { balance, revision } = summary(customer);
      if (body.revision !== revision) throw Error('Solde modifié. Actualisez votre cagnotte.');
      if (balance < reward.cost) throw Error('Solde insuffisant.');
      debit.run(customer, reward.id, -reward.cost, new Date().toISOString());
      return account(customer);
    },
    fulfill(customer, body) {
      if (body.confirm !== true || !Number.isSafeInteger(body.id)) throw Error('Confirmation obligatoire.');
      if (!fulfill.run(new Date().toISOString(), body.id, customer).changes)
        throw Error('Bon invalide ou déjà utilisé.');
      return { ok: true };
    },
    credited(customer) {
      return new Map(
        db
          .prepare(
            'SELECT reservation_id,points FROM loyalty_events WHERE customer_id=? AND reservation_id IS NOT NULL',
          )
          .all(customer)
          .map((r) => [r.reservation_id, r.points]),
      );
    },
  };
}
