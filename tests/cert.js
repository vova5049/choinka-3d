import assert from "node:assert/strict";
import { X509Certificate, createPrivateKey } from "node:crypto";
import "../web/cert.js";
for (let k = 0; k < 40; k++) {
  const { cert, key } = await PanelCert.create("choinka.local", k % 2 ? 10 : 40);
  const c = new X509Certificate(cert);
  assert.ok(c.verify(c.publicKey) && c.checkPrivateKey(createPrivateKey(key)));
  assert.equal(c.checkHost("choinka.local"), "choinka.local");
  assert.ok(new Date(c.validFrom) < new Date() && new Date(c.validTo) > new Date());
  assert.ok(cert.length < 1200 && key.length < 600);
}
console.log("Certyfikat panelu OK");
