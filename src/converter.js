export class InputError extends Error {}
function valid(test, msg = 'This export is incomplete or damaged. Try the original QR code.') {
  if (!test) throw new InputError(msg);
}
function base32(bytes) {
  let out = '',
    val = 0,
    bits = 0;
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  for (const b of bytes) {
    val = (val << 8) | b;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      out += alphabet[(val >>> bits) & 31];
    }
  }
  if (bits) out += alphabet[(val << (5 - bits)) & 31];
  return out;
}
export function makeAccount(bytes, name, issuer, algorithm, digits, type, counter, uid) {
  valid(bytes?.length > 0 && bytes.length <= 1024);
  valid(algorithm && digits && type, 'This export uses an unsupported account format.');
  valid(counter >= 0n && counter <= 9223372036854775807n);
  const obj = {
    secret: btoa(String.fromCharCode(...bytes)),
    name,
    issuer,
    algorithm,
    digits,
    type,
  };
  if (type === 'HOTP' || counter > 0n) obj.counter = String(counter);
  if (uid) obj.uniqueId = uid;
  obj.totpSecret = base32(bytes);
  return obj;
}
const utf = new TextDecoder('utf-8', { fatal: true });
function fields(bytes) {
  let at = 0;
  const take = (n) => {
    valid(Number.isSafeInteger(n) && n >= 0 && at + n <= bytes.length);
    const s = bytes.subarray(at, at + n);
    at += n;
    return s;
  };
  function integer() {
    let v = 0n;
    for (let k = 0; k < 10; k++) {
      valid(at < bytes.length);
      const b = bytes[at++];
      valid(k !== 9 || b < 2);
      v |= BigInt(b & 127) << BigInt(k * 7);
      if (!(b & 128)) return v;
    }
    valid(false);
  }
  const out = new Map();
  while (at < bytes.length) {
    const tag = Number(integer());
    valid(tag >= 8 && tag <= 0xffffffff);
    const num = tag >>> 3,
      wire = tag & 7;
    let value;
    switch (wire) {
      case 0:
        value = integer();
        break;
      case 1:
        take(8);
        continue;
      case 2:
        value = take(Number(integer()));
        break;
      case 5:
        take(4);
        continue;
      default:
        valid(false);
    }
    if (!out.has(num)) out.set(num, []);
    out.get(num).push(value);
  }
  return {
    many: (n) => out.get(n) || [],
    one(n, fallback) {
      const list = out.get(n);
      if (!list) return fallback;
      valid(list.length === 1 && typeof list[0] === typeof fallback);
      return list[0];
    },
    num(n) {
      return this.one(n, 0n);
    },
    str(n) {
      return utf.decode(this.one(n, new Uint8Array()));
    },
  };
}
function account(raw) {
  valid(raw instanceof Uint8Array);
  const f = fields(raw);
  return makeAccount(
    f.one(1, new Uint8Array()),
    f.str(2),
    f.str(3),
    ['SHA1', 'SHA1', 'SHA256', 'SHA512', 'MD5'][f.num(4)],
    ['SIX', 'SIX', 'EIGHT', 'SEVEN'][f.num(5)],
    [null, 'HOTP', 'TOTP'][f.num(6)],
    f.num(7),
    f.str(8),
  );
}
export function decode(text) {
  const value = text.trim();
  valid(
    value.length < 65536 && /^otpauth-migration:\/\/offline\/?\?/i.test(value),
    'Use an export QR or migration URL from Google Authenticator.',
  );
  const params = value
    .slice(value.indexOf('?') + 1)
    .split('&')
    .filter((p) => p.startsWith('data='));
  valid(params.length === 1);
  let raw = decodeURIComponent(params[0].slice(5));
  if (raw.includes('%')) raw = decodeURIComponent(raw);
  raw = raw.replace(/-/g, '+').replace(/_/g, '/');
  valid(/^[A-Za-z0-9+/]+={0,2}$/.test(raw));
  const bytes = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0));
  const f = fields(bytes),
    size = Number(f.num(3) || 1n),
    index = Number(f.num(4)),
    id = String(f.num(5));
  const version = f.num(2);
  valid(
    version === 1n || version === 2n,
    'Unsupported export version. Keyshift supports Google Authenticator exports v1 and v2.',
  );
  valid(size >= 1 && size <= 1000 && index >= 0 && index < size);
  valid(f.many(1).length > 0 && f.many(1).length <= 500, 'No supported accounts in this export.');
  return { accounts: f.many(1).map(account), size, index, id };
}
export function uri(a) {
  const issuer = a.issuer.trim();
  let name = a.name.trim();
  if (issuer && name.startsWith(issuer + ':')) name = name.slice(issuer.length + 1).trim();
  const label =
    (issuer ? encodeURIComponent(issuer) + ':' : '') +
    encodeURIComponent(name || issuer || 'Account');
  return (
    'otpauth://' +
    a.type.toLowerCase() +
    '/' +
    label +
    '?secret=' +
    a.totpSecret +
    (issuer ? '&issuer=' + encodeURIComponent(issuer) : '') +
    '&algorithm=' +
    a.algorithm +
    '&digits=' +
    { SIX: 6, EIGHT: 8, SEVEN: 7 }[a.digits] +
    (a.type === 'HOTP' ? '&counter=' + a.counter : '&period=30')
  );
}
