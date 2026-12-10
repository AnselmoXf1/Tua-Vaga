// Teste end-to-end: login -> upload de imagem -> criar vaga -> verificar imagem
// Uso: node scripts/test-upload-e2e.mjs
import fs from 'node:fs';

const API = 'https://api.tuavaga.site/api/v1';
const EMAIL = 'anselmotrade3@gmail.com';
const PASSWORD = 'Anselmo@Admin2006';

function step(msg) {
  console.log('\n=== ' + msg + ' ===');
}

// 1. Login
step('1. Login admin');
const loginRes = await fetch(`${API}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
});
if (!loginRes.ok) throw new Error('Login falhou: ' + loginRes.status + ' ' + (await loginRes.text()));
const loginData = await loginRes.json();
const token = loginData.data.token;
console.log('OK — token recebido, admin:', loginData.data.admin?.email || loginData.data.admin?.name);

// 2. Upload da imagem
step('2. Upload de imagem (multipart)');
const imgPath = new URL('../public/assets/aistudio/Screenshot_20261209-114430_ebc25abf.png', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const imgBuf = fs.readFileSync(imgPath);
console.log('Ficheiro:', imgPath, '-', imgBuf.length, 'bytes');
const form = new FormData();
form.append('image', new Blob([imgBuf], { type: 'image/png' }), 'teste-e2e.png');
const upRes = await fetch(`${API}/uploads`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}` },
  body: form,
});
if (!upRes.ok) throw new Error('Upload falhou: ' + upRes.status + ' ' + (await upRes.text()));
const upData = await upRes.json();
console.log('OK — url:', upData.data.url, '| provider:', upData.data.provider);
const imageUrl = upData.data.url;

// 3. Buscar categoria
step('3. Buscar categoria');
const catRes = await fetch(`${API}/categories`);
const catData = await catRes.json();
const cat = catData.data.items?.[0] || catData.data[0];
console.log('OK — categoria:', cat.id, cat.name);

// 4. Criar vaga de teste publicada
step('4. Criar vaga de teste (PUBLISHED)');
const jobRes = await fetch(`${API}/admin/jobs`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  body: JSON.stringify({
    title: 'TESTE E2E — Verificação de imagem (ignorar)',
    organization: 'Teste Tuavaga',
    description: 'Vaga criada automaticamente para testar o upload e a leitura de imagem em produção. Pode ser apagada.',
    imageUrl,
    applicationUrl: 'https://tuavaga.site',
    categoryId: cat.id,
    province: 'Cidade de Maputo',
    location: 'Maputo',
    opportunityType: 'EMPREGO',
    workMode: 'PRESENCIAL',
    salary: null,
    requirements: 'Requisitos de teste.',
    responsibilities: 'Responsabilidades de teste.',
    requiredDocuments: null,
    applicationDeadline: null,
    isFeatured: false,
    status: 'PUBLISHED',
  }),
});
if (!jobRes.ok) throw new Error('Criar vaga falhou: ' + jobRes.status + ' ' + (await jobRes.text()));
const jobData = await jobRes.json();
console.log('OK — vaga criada:', jobData.data.id, '| slug:', jobData.data.slug);
console.log('imageUrl gravado:', jobData.data.imageUrl || jobData.data.image_url);

// 5. Ler a vaga pela API pública
step('5. Ler vaga pela API pública');
const pubRes = await fetch(`${API}/jobs/${jobData.data.slug}`);
if (!pubRes.ok) throw new Error('Ler vaga falhou: ' + pubRes.status);
const pubData = await pubRes.json();
const pubImage = pubData.data.imageUrl;
console.log('OK — imageUrl público:', pubImage);

// 6. Carregar a imagem resolvida (como o frontend faz)
step('6. Carregar a imagem (como o <img> do frontend)');
const base = 'https://api.tuavaga.site';
const resolved = /^https?:/i.test(pubImage || '') ? pubImage : base + pubImage;
console.log('URL resolvida:', resolved);
const imgRes = await fetch(resolved);
console.log('HTTP status:', imgRes.status);
console.log('Content-Type:', imgRes.headers.get('content-type'));
console.log('Cache-Control:', imgRes.headers.get('cache-control'));
if (!imgRes.ok) throw new Error('Imagem NÃO carregou — fallback azul aconteceria!');
const buf = Buffer.from(await imgRes.arrayBuffer());
console.log('Bytes recebidos:', buf.length);
const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
console.log('Assinatura PNG válida:', isPng);
if (!isPng) throw new Error('Resposta não é uma imagem PNG!');

console.log('\n>>> SUCESSO: upload, gravação e leitura da imagem funcionam. O fallback azul NÃO deve ocorrer nesta vaga.');
console.log('>>> Vaga visível em: https://tuavaga.site/vagas/' + jobData.data.slug);
