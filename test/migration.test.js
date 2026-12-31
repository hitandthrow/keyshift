import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decode, uri, InputError } from '../src/converter.js';

// Construct synthetic protobuf messages in memory. No exported user data is needed.
function varint(n) {
  let value = BigInt(n);
  const bytes = [];
  while (value > 127n) {
    bytes.push(Number(value & 127n) | 128);
    value >>= 7n;
  }
  return [...bytes, Number(value)];
}
function field(number, value) {
  if (typeof value === 'number' || typeof value === 'bigint') return [number * 8, ...varint(value)];
  const bytes = Buffer.from(value);
  return [number * 8 + 2, ...varint(bytes.length), ...bytes];
}
function sample({
  version = 2,
  name = 'alice@example.com',
  issuer = 'Example',
  type = 2,
  counter = 0n,
  index = 0,
  size = 1,
  seed = 'foobar',
} = {}) {
  const account = [
    ...field(1, seed),
    ...field(2, name),
    ...field(3, issuer),
    ...field(4, 1),
    ...field(5, 1),
    ...field(6, type),
    ...field(7, counter),
  ];
  const bytes = [...field(1, account), ...field(2, version), ...field(3, size), ...field(4, index)];
  return (
    'otpauth-migration://offline?data=' + encodeURIComponent(Buffer.from(bytes).toString('base64'))
  );
}
for (const version of [1, 2]) {
  test('reads a synthetic version ' + version + ' export', () => {
    const { accounts } = decode(sample({ version }));
    assert.equal(accounts.length, 1);
    const [a] = accounts;
    assert.equal(a.totpSecret, 'MZXW6YTBOI');
    assert.equal(a.secret, 'Zm9vYmFy');
    assert.equal(a.name, 'alice@example.com');
    const result = new URL(uri(a));
    assert.equal(result.hostname, 'totp');
    assert.equal(result.searchParams.get('period'), '30');
    assert.equal(result.searchParams.get('secret'), a.totpSecret);
  });
}
test('preserves raw plus signs in migration data', () => {
  const url = sample({ seed: Buffer.alloc(10, 0xfb) });
  assert.ok(url.includes('%2B'));
  assert.deepEqual(decode(url), decode(decodeURIComponent(url)));
});
test('preserves HOTP counters larger than Number.MAX_SAFE_INTEGER', () => {
  const counter = 9007199254740995n;
  const a = decode(sample({ counter, type: 1 })).accounts[0];
  const result = new URL(uri(a));
  assert.equal(result.hostname, 'hotp');
  assert.equal(result.searchParams.get('counter'), String(counter));
  assert.equal(result.searchParams.has('period'), false);
});
test('encodes Unicode names and reserved characters without repeating the issuer', () => {
  const issuer = 'A & B',
    name = 'A & B:नमस्ते?x#y';
  const u = new URL(uri(decode(sample({ issuer, name })).accounts[0]));
  assert.equal(decodeURIComponent(u.pathname), '/' + name);
  assert.equal(u.searchParams.get('issuer'), issuer);
});
test('checks batch boundaries and rejects unsupported data', () => {
  const p = decode(sample({ index: 1, size: 2 }));
  assert.deepEqual([p.index, p.size], [1, 2]);
  for (const bad of [
    '',
    'https://example.com',
    sample({ version: 99 }),
    sample({ index: 2, size: 2 }),
    sample({ seed: '' }),
    sample({ type: 77 }),
  ]) {
    assert.throws(() => decode(bad), InputError);
  }
});
