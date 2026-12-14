// Security tests for the account database. Runs every SQL file in a real Postgres
// (PGlite, in Node — nothing online is touched) and calls the functions the way the
// app does: as the public "anon" role.
//
//   cd database/test
//   npm install
//   npm test
//
// Every check prints PASS or FAIL; the exit code is 1 if anything fails.
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { readFileSync } from 'node:fs';

const sql = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const db = new PGlite({ extensions: { pgcrypto } });
await db.exec('create schema if not exists extensions; create role anon; create role authenticated;');
await db.exec(sql('accounts.sql'));
await db.query(`select elder_register('舊帳號', '1234')`); // an account made before upgrade 2 (4-character password)
for (const f of ['upgrade-2-accounts-ngo.sql', 'upgrade-3-requests.sql']) {
  await db.exec(sql(f));
  await db.exec(sql(f)); // running a file twice must be safe
}

let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const j = async (q, ...a) => Object.values((await db.query(q, a)).rows[0])[0];
const denied = async (q) => { try { const r = await db.query(q); return r.rows.length === 0; } catch { return true; } };
const asAnon = () => db.exec('set role anon');
const asOwner = () => db.exec('reset role');
const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
const yesterday = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
const booking = (extra = {}) => ({ date: tomorrow, start: '14:30', end: '16:30', hours: 2, town: '花蓮市', address: '中山路 1 號', ...extra });

await asAnon();
console.log('— sign-in');
let r = await j(`select elder_login($1,$2)`, '舊帳號', '1234');
ok(r.ok && r.token, 'old 4-character account still signs in');
ok(!(await j(`select elder_register($1,$2)`, '小明', '12345')).ok, 'new password needs 6+ characters');
r = await j(`select elder_register($1,$2)`, '小明', 'secret-1');
ok(r.ok && r.token.length === 64, 'register returns a session token');
const tok = r.token;
ok(!(await j(`select elder_register($1,$2)`, '小明', 'other-pw')).ok, 'names are unique');

console.log('— null / empty / wrong values never sign in');
ok(!(await j(`select elder_login($1,$2)`, '小明', null)).ok, 'login with a NULL password is refused');
ok(!(await j(`select elder_login($1,$2)`, '小明', '')).ok, 'login with an empty password is refused');
ok(!(await j(`select elder_login($1,$2)`, null, 'secret-1')).ok, 'login with a NULL name is refused');
ok(!(await j(`select elder_change_password($1,$2,$3)`, tok, null, 'hacked-1')).ok, 'change password with a NULL old password is refused');
ok(!(await j(`select elder_change_password($1,$2,$3)`, tok, 'secret-1', null)).ok, 'change password to NULL is refused');
ok(!(await j(`select elder_delete_account($1,$2)`, tok, null)).ok, 'delete with a NULL password is refused');
ok(!(await j(`select elder_session($1)`, null)).ok, 'NULL token is signed out');
ok(!(await j(`select elder_register($1,$2)`, '空密碼', null).catch(() => ({ ok: false }))).ok, 'register with a NULL password is refused');
ok((await j(`select elder_login($1,$2)`, '小明', 'secret-1')).ok, 'the real password still works');

console.log('— lockout, password change, sign-out');
for (let i = 0; i < 5; i++) await j(`select elder_login($1,$2)`, '小明', 'bad' + i);
r = await j(`select elder_login($1,$2)`, '小明', 'secret-1');
ok(!r.ok && r.error === 'locked', 'locked after 5 wrong passwords');
await asOwner(); await db.exec(`update elder_accounts set locked_until = now() - interval '1 minute' where name = '小明'`); await asAnon();
ok((await j(`select elder_change_password($1,$2,$3)`, tok, 'secret-1', 'secret-2')).ok, 'change password');
ok((await j(`select elder_login($1,$2)`, '小明', 'secret-2')).ok, 'new password works');
await j(`select elder_logout($1)`, tok);
ok((await j(`select elder_session($1)`, tok)).error === 'signed_out', 'sign-out ends the session');

console.log('— the public key cannot read private tables');
ok(await denied('select * from elder_accounts'), 'accounts table');
ok(await denied('select * from elder_sessions'), 'sessions table');
ok(await denied('select * from elder_requests'), 'bookings table');
ok(await denied('select * from ngo_missions'), 'NGO missions table');
ok(await denied('select * from elder_accounts_list'), 'account name list');
ok(await denied('select * from ngo_requests'), 'NGO application list');
let blocked = false; try { await j(`select ngo_approve($1)`, '小明'); } catch { blocked = true; }
ok(blocked, 'cannot approve NGOs');
blocked = false; try { await j(`select elder_who($1)`, 'x'); } catch { blocked = true; }
ok(blocked, 'cannot call internal helpers');

console.log('— NGO accounts');
const elder = (await j(`select elder_login($1,$2)`, '小明', 'secret-2')).token;
ok(!(await j(`select elder_register_ngo($1,$2,$3)`, 'NGO甲', '1234567', { orgName: '甲協會', email: 'a@example.org' })).ok, 'NGO password needs 8+');
ok(!(await j(`select elder_register_ngo($1,$2,$3)`, 'NGO甲', 'ngo-pass-1', { orgName: '甲協會', email: 'nope' })).ok, 'NGO needs an email');
r = await j(`select elder_register_ngo($1,$2,$3)`, 'NGO甲', 'ngo-pass-1', { orgName: '甲協會', email: 'A@Example.org', phone: '03' });
ok(r.ok && r.ngo_status === 'pending', 'NGO starts pending');
const ngo = r.token;
ok((await j(`select ngo_inbox($1)`, ngo)).error === 'not_approved', 'pending NGO has no inbox');
ok(!(await j(`select ngo_publish($1,$2,$3)`, ngo, '1796000000000', { title: '淨灘' })).ok, 'pending NGO cannot publish');
await asOwner(); await j(`select ngo_approve($1)`, 'NGO甲'); await asAnon();
r = await j(`select ngo_publish($1,$2,$3)`, ngo, '1796000000000', { title: '淨灘', organizer: 'FAKE', organizerId: 'fake@x' });
ok(r.ok && r.data.organizer === '甲協會' && r.data.organizerId === 'a@example.org', 'organiser always comes from the approved account');

console.log('— 居家 bookings → NGO inbox');
ok((await j(`select elder_request_create($1,$2,$3)`, elder, 'clean', booking({ town: '中山路 1 號' }))).error === 'invalid', 'town must be one of the 13 townships');
ok((await j(`select elder_request_create($1,$2,$3)`, elder, 'clean', booking({ end: '<b>' }))).error === 'invalid', 'end time is checked');
ok((await j(`select elder_request_create($1,$2,$3)`, elder, 'aid', booking())).error === 'invalid', 'a rental needs the device name');
ok((await j(`select elder_request_create($1,$2,$3)`, elder, null, booking())).error === 'invalid', 'NULL kind is refused');
ok((await j(`select elder_request_create($1,$2,$3)`, ngo, 'clean', booking())).error === 'not_elder', 'an NGO account cannot book');
const idClean = (await j(`select elder_request_create($1,$2,$3)`, elder, 'clean', booking())).id;
const idAid = (await j(`select elder_request_create($1,$2,$3)`, elder, 'aid', booking({ start: '10:00', end: '11:00', hours: 1, itemZh: '助行器', itemEn: 'Walker' }))).id;
ok(idClean && idAid, 'elder books cleaning and a walker rental');
r = await j(`select ngo_inbox($1)`, ngo);
ok(r.ok && r.requests.length === 2 && r.requests.some((x) => x.kind === 'aid'), 'NGO inbox shows both, including the rental');
ok(!(await j(`select ngo_inbox($1)`, elder)).ok, 'an elder cannot open the inbox');
r = await j(`select ngo_request_decide($1,$2,$3,$4,$5,$6)`, ngo, idClean, true, '1796000000001', { title: '打掃・花蓮市' }, null);
ok(r.ok && r.data.organizer === '甲協會', 'NGO accepts → mission');
ok(!(await j(`select ngo_request_decide($1,$2,$3,$4,$5,$6)`, ngo, idClean, true, '1796000000002', { title: 'x' }, null)).ok, 'cannot accept twice');
ok(!(await j(`select elder_request_cancel($1,$2)`, elder, idClean)).ok, 'an accepted booking cannot be cancelled by the elder');
await j(`select ngo_delete_mission($1,$2)`, ngo, '1796000000001');
r = await j(`select elder_my_requests($1)`, elder);
ok(r.requests.find((x) => x.id == idClean).status === 'rejected', 'deleting the mission tells the elder');
ok((await j(`select elder_request_cancel($1,$2)`, elder, idAid)).ok, 'elder cancels a waiting booking');

console.log('— the 5-booking limit counts upcoming bookings only');
await asOwner();
for (let i = 0; i < 5; i++) await db.query(`insert into elder_requests (requester, kind, data) values ('小明', 'walk', $1)`, [booking({ date: yesterday })]);
await asAnon();
ok((await j(`select elder_request_create($1,$2,$3)`, elder, 'walk', booking({ start: '09:00', end: '10:00', hours: 1 }))).ok, 'old untaken bookings do not block a new one');
for (const start of ['10:00', '11:00', '12:00', '13:00']) await j(`select elder_request_create($1,$2,$3)`, elder, 'walk', booking({ start, end: start.replace(/:00$/, ':30'), hours: 1 }));
ok((await j(`select elder_request_create($1,$2,$3)`, elder, 'walk', booking({ start: '15:00', end: '16:00', hours: 1 }))).error === 'too_many', 'a 6th upcoming booking is refused');

console.log('— one booking per service, date and time');
const other = (await j(`select elder_register($1,$2)`, '小華', 'secret-3')).token;
ok((await j(`select elder_request_create($1,$2,$3)`, other, 'clean', booking())).ok, 'the first cleaning booking at a time goes through');
ok((await j(`select elder_request_create($1,$2,$3)`, elder, 'clean', booking())).error === 'taken', 'the same cleaning time cannot be booked twice, even by another elder');
ok((await j(`select elder_request_create($1,$2,$3)`, other, 'clean', booking({ start: '09:00', end: '11:00' }))).ok, 'a different time is still allowed');
ok((await j(`select elder_request_create($1,$2,$3)`, other, 'aid', booking({ itemZh: '助行器', itemEn: 'Walker' }))).ok, 'a rental at the cleaning time is not a clash');
ok((await j(`select elder_request_create($1,$2,$3)`, other, 'aid', booking({ itemZh: '拐杖', itemEn: 'Cane' }))).error === 'taken', 'the same rental time cannot be booked twice');
ok((await j(`select elder_request_create($1,$2,$3)`, other, 'aid', booking({ start: '10:00', end: '11:00', hours: 1, itemZh: '助行器', itemEn: 'Walker' }))).ok, 'a slot freed by a cancellation can be booked again');

console.log('— delete account');
ok(!(await j(`select elder_delete_account($1,$2)`, elder, 'wrong')).ok, 'delete needs the password');
ok((await j(`select elder_delete_account($1,$2)`, elder, 'secret-2')).ok, 'delete account');
ok(!(await j(`select elder_login($1,$2)`, '小明', 'secret-2')).ok, 'deleted account cannot sign in');
await asOwner();
ok((await db.query(`select count(*)::int n from elder_requests where requester = '小明'`)).rows[0].n === 0, 'its bookings are deleted too');

console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
