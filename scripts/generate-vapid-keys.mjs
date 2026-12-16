/**
 * Gera um par de chaves VAPID (EC P-256) para Web Push Notifications.
 * Uso: node scripts/generate-vapid-keys.mjs
 *
 * Copia os valores para o .env e para as variáveis de ambiente do Render.
 */
import crypto from 'node:crypto';

const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', {
  namedCurve: 'prime256v1',
  publicKeyEncoding: { type: 'spki', format: 'der' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

// A chave pública VAPID é os últimos 65 bytes do DER (ponto não comprimido), em base64url
const pubKeyBase64url = Buffer.from(publicKey).slice(-65).toString('base64url');
// A chave privada PEM, com newlines escapados para caber numa variável de ambiente de uma linha
const privKeyPemOneLine = privateKey.replace(/\n/g, '\\n');

console.log('\n=== Chaves VAPID geradas ===\n');
console.log('Adiciona estas variáveis ao .env e ao Render:\n');
console.log(`VAPID_PUBLIC_KEY="${pubKeyBase64url}"`);
console.log(`VAPID_PRIVATE_KEY_PEM="${privKeyPemOneLine}"`);
console.log('\nA chave pública vai também para o frontend (VITE_VAPID_PUBLIC_KEY).\n');
