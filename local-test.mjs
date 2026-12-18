// Local-only test launcher. Neither production storage nor provider keys are inherited.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { tier, earnPoints } from './public/loyalty-rules.js';

const verify = process.argv.includes('--verify');
const port = verify ? 18771 : 4180;
const origin = 'http://127.0.0.1:' + port;
const data = mkdtempSync(join(tmpdir(), 'ecolav-local-'));
const adminPassword = 'EcoLav-Demo-Admin-26';
const demo = {
  phone: '00000001',
  password: 'Demo2026',
  first_name: 'Camille',
  last_name: 'Test',
  vehicle_model: 'Renault Clio',
  vehicle_plate: '101 TU 2026',
};
const env = { HOST: '127.0.0.1', PORT: String(port), DATA_DIR: data, ADMIN_PASSWORD: adminPassword };
for (const key of ['PATH', 'SystemRoot', 'TMP', 'TEMP', 'HOME', 'USERPROFILE'])
  if (process.env[key]) env[key] = process.env[key];
const server = spawn(process.execPath, ['server.mjs'], {
  cwd: fileURLToPath(new URL('.', import.meta.url)),
  env,
  stdio: ['ignore', 'pipe', 'inherit'],
});
function client() {
  let cookie = '';
  return async (route, body, expected = 200, method = body ? 'POST' : 'GET') => {
    const res = await fetch(origin + '/api/' + route, {
      method,
      headers: { cookie, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.headers.has('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0];
    const result = await res.json();
    assert.equal(res.status, expected, route + ' ' + JSON.stringify(result));
    return result;
  };
}
try {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('Startup timeout')), 12000);
    server.stdout.on('data', (s) => {
      if (String(s).includes('http://')) {
        clearTimeout(timer);
        resolve();
      }
    });
    server.once('exit', () => {
      clearTimeout(timer);
      reject(Error('Server exited'));
    });
  });
  const admin = client(),
    user = client(),
    anon = client();
  await admin('admin-login', { password: adminPassword });
  async function signIn(agent, customer) {
    await agent('register', customer);
    const claim = (await admin('admin/claims')).find((c) => c.phone === customer.phone);
    await admin('admin/claims', { id: claim.id, at: claim.at, action: 'approve', confirm: true });
    await agent('login', { phone: customer.phone, password: customer.password });
    return (await agent('session')).customer;
  }
  const profile = await signIn(user, demo);
  const account = () => user('client/loyalty');
  assert.equal((await account()).balance, 0);
  const add = (date, service = 6, extra = {}) =>
    admin('reservations', {
      phone: demo.phone,
      vehicle_model: demo.vehicle_model,
      vehicle_plate: demo.vehicle_plate,
      date,
      start: 600,
      lane: 1,
      services: [service],
      ...extra,
    });
  const pay = (id, amount, expected = 200) =>
    admin(
      'admin/reservation-payment',
      { id, confirm: true, expected_total: amount * 1000, received: amount + 10 },
      expected,
    );
  // Three past transactions with catalogue prices. No fabricated starting balance.
  const a = await add('2026-11-02'),
    b = await add('2026-11-03'),
    c = await add('2026-11-04', 2);
  assert.equal((await account()).balance, 0);
  await pay(a.id, 70);
  await pay(b.id, 70);
  await pay(c.id, 20);
  const start = await account();
  assert.equal(start.balance, 112);
  assert.equal(start.tier, 'silver');
  if (verify) {
    assert.deepEqual([0, 99, 100, 249, 250].map(tier), ['bronze', 'bronze', 'silver', 'silver', 'gold']);
    assert.equal(earnPoints(25000), 18);
    await anon('client/loyalty', undefined, 401);
    await admin('client/loyalty', undefined, 404);
    await pay(a.id, 70, 400);
    const other = client(),
      otherProfile = await signIn(other, { ...demo, phone: '00000002', vehicle_plate: '222 TU 2222' });
    const use = { reward: 'express', revision: start.revision, confirm: true };
    await other('client/loyalty/redeem', { ...use, customer_id: profile.id, revision: 0 }, 400);
    await user('client/loyalty/redeem', { ...use, reward: 'unknown' }, 400);
    await user('client/loyalty/redeem', { ...use, confirm: false }, 400);
    const next = await user('client/loyalty/redeem', { ...use, cost: 1 });
    assert.equal(next.balance, 12);
    assert.equal(next.vouchers.length, 1);
    await user('client/loyalty/redeem', use, 400);
    await user('client/loyalty/redeem', { ...use, revision: next.revision }, 400);
    const lookup = () => admin('admin/customer?phone=' + demo.phone + '&history=1&page=1');
    assert.deepEqual((await lookup()).loyalty.vouchers, next.vouchers);
    const voucher = { id: next.vouchers[0].id, customer_id: profile.id, confirm: true };
    await user('admin/loyalty/fulfill', voucher, 400);
    await admin('admin/loyalty/fulfill', { ...voucher, customer_id: otherProfile.id }, 400);
    await admin('admin/loyalty/fulfill', voucher);
    await admin('admin/loyalty/fulfill', voucher, 400);
    assert.equal((await account()).vouchers.length, 0);
    const restored = await lookup();
    assert.equal(restored.loyalty.vouchers.length, 0);
    assert.ok(restored.loyalty.events.find((e) => e.id === voucher.id).fulfilled_at);
    const discounted = await add('2026-11-05', 3);
    await admin('admin/reservation-discount', {
      id: discounted.id,
      amount: 5,
      expected_total: 30000,
      expected_discount: 0,
      confirm: true,
    });
    await pay(discounted.id, 30, 400);
    await pay(discounted.id, 25);
    assert.equal((await account()).balance, 30);
    const canceled = await add('2026-11-06', 3);
    await admin('admin/reservation', { id: canceled.id, confirm: true }, 200, 'DELETE');
    await pay(canceled.id, 30, 400);
    const guest = await add('2026-11-07', 3, { guest: true });
    await pay(guest.id, 30);
    const contact = { phone: '00000004', name: 'Contact Test', vehicle_plate: '444 TU 4444' };
    const unverified = await add('2026-11-09', 3, contact);
    await pay(unverified.id, 30);
    const beforeActivation = await admin('admin/customer?phone=' + contact.phone + '&history=1');
    assert.equal(beforeActivation.activated, false);
    assert.equal(beforeActivation.loyalty.balance, 0);
    const verified = client();
    await signIn(verified, { ...demo, ...contact });
    assert.equal((await verified('client/loyalty')).balance, 0);
    const afterActivation = await add('2026-11-10', 3, contact);
    await pay(afterActivation.id, 30);
    assert.equal((await verified('client/loyalty')).balance, 21);
    const rows = await user('history');
    assert.equal(rows.find((r) => r.id === canceled.id).loyalty_points, 0);
    assert.equal(rows.find((r) => r.id === discounted.id).loyalty_points, 18);
    assert.equal((await account()).balance, 30);
    assert.equal((await other('client/loyalty')).balance, 0);
    console.log(
      'PASS loyalty, tiers, settlement, voucher validation, isolation, guest, cancellation, duplicate and stale actions',
    );
  } else {
    console.log('Local test site ready at ' + origin);
    await once(server, 'exit');
  }
} finally {
  if (server.exitCode === null && server.signalCode === null) {
    const done = once(server, 'exit');
    server.kill();
    await done;
  }
  if (verify) rmSync(data, { recursive: true, force: true });
}
