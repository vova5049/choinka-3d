// Certyfikat panelu powstaje w przeglądarce, osobno dla każdej płytki.
// Samopodpisany X.509 v3, ECDSA P-256 i SHA-256. Klucz trafia tylko do XIAO.
(function () {
  "use strict";
  const bytes = (...parts) => parts.flatMap((p) => Array.from(p));
  function der(tag, ...parts) {
    const body = bytes(...parts);
    const size = body.length;
    const length = size < 128 ? [size] : size < 256 ? [0x81, size] : [0x82, size >> 8, size & 255];
    return [tag, ...length, ...body];
  }
  const text = (s) => new TextEncoder().encode(s);
  const sequence = (...p) => der(0x30, ...p);
  const oid = (...p) => der(0x06, p);
  function integer(value) {
    let v = Array.from(value);
    while (v.length > 1 && v[0] === 0 && v[1] < 128) v.shift();
    if (v[0] > 127) v = [0, ...v];
    return der(0x02, v);
  }
  // Od 2050 roku X.509 wymaga dłuższego zapisu daty.
  function time(date) {
    const s = date.toISOString().replace(/[-:T]/g, "").slice(0, 14) + "Z";
    return date.getUTCFullYear() < 2050 ? der(0x17, text(s.slice(2))) : der(0x18, text(s));
  }
  function pem(name, data) {
    const base = btoa(String.fromCharCode(...data)).match(/.{1,64}/g).join("\n");
    return `-----BEGIN ${name}-----\n${base}\n-----END ${name}-----\n`;
  }
  async function create(host, years = 10) {
    const algorithm = { name: "ECDSA", namedCurve: "P-256" };
    const pair = await crypto.subtle.generateKey(algorithm, true, ["sign", "verify"]);
    const spki = new Uint8Array(await crypto.subtle.exportKey("spki", pair.publicKey));
    const pkcs8 = new Uint8Array(await crypto.subtle.exportKey("pkcs8", pair.privateKey));
    const signature = sequence(oid(0x2a, 0x86, 0x48, 0xce, 0x3d, 0x04, 0x03, 0x02));
    const name = sequence(der(0x31, sequence(oid(0x55, 0x04, 0x03), der(0x0c, text(host)))));
    const start = new Date(Date.now() - 86400000);
    const end = new Date(start);
    end.setUTCFullYear(end.getUTCFullYear() + years);
    const serial = crypto.getRandomValues(new Uint8Array(16));
    serial[0] = (serial[0] & 0x7f) | 0x40;
    const san = sequence(oid(0x55, 0x1d, 0x11), der(0x04, sequence(der(0x82, text(host)))));
    const body = sequence(
      der(0xa0, integer([2])), integer(serial), signature, name,
      sequence(time(start), time(end)), name, spki, der(0xa3, sequence(san)),
    );
    const raw = new Uint8Array(
      await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, pair.privateKey, Uint8Array.from(body)),
    );
    const sign = sequence(integer(raw.slice(0, 32)), integer(raw.slice(32)));
    return {
      cert: pem("CERTIFICATE", sequence(body, signature, der(0x03, [0], sign))),
      key: pem("PRIVATE KEY", pkcs8),
    };
  }
  globalThis.PanelCert = { create };
})();
