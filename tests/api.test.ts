import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../server/app.ts';
import { resetDbForTests } from '../server/db/database.ts';

let server: http.Server;
let baseUrl = '';
let tempDbPath = '';

async function requestJson(
  method: string,
  urlPath: string,
  options: {
    body?: unknown;
    headers?: Record<string, string>;
    cookie?: string;
  } = {}
) {
  const headers: Record<string, string> = {
    'X-Requested-With': 'TuavagaApp',
    ...(options.headers || {}),
  };
  if (options.cookie) {
    headers.Cookie = options.cookie;
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await res.text();
  let json: any = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }

  return {
    status: res.status,
    headers: res.headers,
    data: json,
  };
}

describe('Tuavaga.site API & Business Rules', () => {
  before(async () => {
    tempDbPath = path.join(os.tmpdir(), `tuavaga-test-${Date.now()}.sqlite`);
    process.env.TUAVAGA_DB_PATH = tempDbPath;
    // Forçar o provedor de storage local nos testes (não tocar na conta Cloudinary)
    delete process.env.CLOUDINARY_URL;
    delete process.env.CLOUDINARY_CLOUD_NAME;
    delete process.env.CLOUDINARY_API_KEY;
    delete process.env.CLOUDINARY_API_SECRET;
    delete process.env.ADMIN_EMAIL;
    delete process.env.ADMIN_PASSWORD;
    await resetDbForTests();

    const app = await createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr !== 'string') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
    await resetDbForTests();
    for (const suffix of ['', '-wal', '-shm']) {
      const f = `${tempDbPath}${suffix}`;
      if (fs.existsSync(f)) {
        fs.unlinkSync(f);
      }
    }
  });

  let adminCookie = '';
  let adminToken = '';
  let categoryId = '';
  let draftJobId = '';
  let publishedJobId = '';
  let publishedSlug = '';

  it('bloqueia rotas administrativas sem autenticação', async () => {
    const r1 = await requestJson('GET', '/api/v1/admin/jobs');
    assert.equal(r1.status, 401);

    const r2 = await requestJson('POST', '/api/v1/admin/jobs', { body: {} });
    assert.equal(r2.status, 401);

    const r3 = await requestJson('GET', '/api/v1/analytics/dashboard');
    assert.equal(r3.status, 401);
  });

  it('permite configuração inicial única do administrador e bloqueia segundo registo', async () => {
    const statusRes = await requestJson('GET', '/api/v1/auth/status');
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.data.data.needsSetup, true);

    const setupRes = await requestJson('POST', '/api/v1/auth/setup', {
      body: {
        name: 'Admin Teste',
        email: 'admin@tuavaga.mz',
        password: 'SenhaSegura2026!',
      },
    });
    assert.equal(setupRes.status, 201);
    assert.ok(setupRes.data.data.token);

    // Segundo setup deve ser bloqueado (registo público proibido)
    const secondSetup = await requestJson('POST', '/api/v1/auth/setup', {
      body: {
        name: 'Intruso',
        email: 'intruso@tuavaga.mz',
        password: 'SenhaSegura2026!',
      },
    });
    assert.equal(secondSetup.status, 403);
  });

  it('rejeita palavra-passe inválida e autentica login administrativo válido', async () => {
    const badLogin = await requestJson('POST', '/api/v1/auth/login', {
      body: { email: 'admin@tuavaga.mz', password: 'errada' },
    });
    assert.equal(badLogin.status, 401);

    const okLogin = await requestJson('POST', '/api/v1/auth/login', {
      body: { email: 'admin@tuavaga.mz', password: 'SenhaSegura2026!' },
    });
    assert.equal(okLogin.status, 200);
    adminToken = okLogin.data.data.token;
    const setCookie = okLogin.headers.get('set-cookie');
    assert.ok(setCookie && setCookie.includes('tuavaga_admin_token='));
    adminCookie = setCookie.split(';')[0];

    const meRes = await requestJson('GET', '/api/v1/auth/me', { cookie: adminCookie });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.data.data.admin.email, 'admin@tuavaga.mz');
  });

  it('lista as 12 categorias iniciais e protege categorias em uso contra eliminação', async () => {
    const catsRes = await requestJson('GET', '/api/v1/categories');
    assert.equal(catsRes.status, 200);
    assert.equal(catsRes.data.data.length, 12);
    categoryId = catsRes.data.data[0].id;
  });

  it('valida URL de candidatura e cria rascunho invisível ao público', async () => {
    const invalidUrlRes = await requestJson('POST', '/api/v1/admin/jobs', {
      cookie: adminCookie,
      body: {
        title: 'Analista Financeiro',
        organization: 'Empresa Teste',
        description: 'Descrição completa com mais de vinte caracteres para validação.',
        applicationUrl: 'javascript:alert(1)',
        categoryId,
        province: 'Cidade de Maputo',
        location: 'Baixa de Maputo',
        opportunityType: 'EMPREGO',
        workMode: 'PRESENCIAL',
        requirements: 'Licenciatura em Finanças',
        responsibilities: 'Controlo orçamental e relatórios mensais',
        isFeatured: false,
        status: 'DRAFT',
      },
    });
    assert.equal(invalidUrlRes.status, 400);

    const draftRes = await requestJson('POST', '/api/v1/admin/jobs', {
      cookie: adminCookie,
      body: {
        title: 'Rascunho Interno',
        organization: 'Entidade Privada',
        description: 'Esta oportunidade está em rascunho e nunca deve aparecer no portal público.',
        applicationUrl: 'https://exemplo.co.mz/vagas/rascunho',
        categoryId,
        province: 'Sofala',
        location: 'Beira',
        opportunityType: 'EMPREGO',
        workMode: 'PRESENCIAL',
        requirements: 'Experiência mínima de 2 anos',
        responsibilities: 'Gestão operacional',
        isFeatured: false,
        status: 'DRAFT',
      },
    });
    assert.equal(draftRes.status, 201);
    draftJobId = draftRes.data.data.id;

    // Público não deve ver rascunhos
    const publicList = await requestJson('GET', '/api/v1/jobs');
    assert.equal(publicList.status, 200);
    assert.equal(publicList.data.data.items.length, 0);

    const publicDraftBySlug = await requestJson('GET', `/api/v1/jobs/${draftRes.data.data.slug}`);
    assert.equal(publicDraftBySlug.status, 404);
  });

  it('publica vaga, verifica pesquisa, filtros, link de candidatura, visualizações e SEO', async () => {
    const createPub = await requestJson('POST', '/api/v1/admin/jobs', {
      cookie: adminCookie,
      body: {
        title: 'Engenheiro de Software Full-Stack',
        organization: 'MozTech Lda',
        description: 'Desenvolvimento de plataformas digitais de alto impacto em Moçambique.',
        applicationUrl: 'https://moztech.co.mz/carreiras/fullstack',
        categoryId,
        province: 'Cidade de Maputo',
        location: 'Polana Cimento',
        opportunityType: 'EMPREGO',
        workMode: 'HIBRIDO',
        salary: '75.000 MZN',
        requirements: 'TypeScript, Node.js e React',
        responsibilities: 'Arquitectura e entrega de aplicações web',
        requiredDocuments: 'CV e Carta de Motivação',
        applicationDeadline: '2029-12-31',
        isFeatured: true,
        status: 'PUBLISHED',
      },
    });
    assert.equal(createPub.status, 201);
    publishedJobId = createPub.data.data.id;
    publishedSlug = createPub.data.data.slug;

    // Pesquisa e filtros
    const searchRes = await requestJson(
      'GET',
      '/api/v1/jobs?search=MozTech&province=Cidade%20de%20Maputo&opportunityType=EMPREGO'
    );
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.data.data.items.length, 1);
    assert.equal(
      searchRes.data.data.items[0].applicationUrl,
      'https://moztech.co.mz/carreiras/fullstack'
    );

    // Visualização pública individual regista vista e devolve link
    const detailRes = await requestJson('GET', `/api/v1/jobs/${publishedSlug}`);
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.data.data.job.canApply, true);
    assert.equal(
      detailRes.data.data.job.applicationUrl,
      'https://moztech.co.mz/carreiras/fullstack'
    );

    const analyticsRes = await requestJson('GET', '/api/v1/analytics/dashboard', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(analyticsRes.status, 200);
    assert.equal(analyticsRes.data.data.totals.totalViews, 1);
    assert.equal(analyticsRes.data.data.totals.publishedJobs, 1);
    assert.equal(analyticsRes.data.data.totals.draftJobs, 1);

    // Sitemap inclui vaga publicada e exclui rascunho
    const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`);
    const sitemapXml = await sitemapRes.text();
    assert.equal(sitemapRes.status, 200);
    assert.ok(sitemapXml.includes(publishedSlug));
    assert.ok(!sitemapXml.includes('rascunho-interno'));
  });

  it('impede candidatura em vaga encerrada ou expirada', async () => {
    // Encerrar vaga
    const closeRes = await requestJson('PATCH', `/api/v1/admin/jobs/${publishedJobId}/status`, {
      cookie: adminCookie,
      body: { status: 'CLOSED' },
    });
    assert.equal(closeRes.status, 200);

    const closedPublic = await requestJson('GET', `/api/v1/jobs/${publishedSlug}`);
    assert.equal(closedPublic.status, 200);
    assert.equal(closedPublic.data.data.job.isClosed, true);
    assert.equal(closedPublic.data.data.job.canApply, false);
    assert.equal(closedPublic.data.data.job.applicationUrl, '');

    // Reabrir com prazo no passado (expirada)
    const editExpired = await requestJson('PUT', `/api/v1/admin/jobs/${publishedJobId}`, {
      cookie: adminCookie,
      body: {
        title: 'Engenheiro de Software Full-Stack',
        organization: 'MozTech Lda',
        description: 'Desenvolvimento de plataformas digitais de alto impacto em Moçambique.',
        applicationUrl: 'https://moztech.co.mz/carreiras/fullstack',
        categoryId,
        province: 'Cidade de Maputo',
        location: 'Polana Cimento',
        opportunityType: 'EMPREGO',
        workMode: 'HIBRIDO',
        requirements: 'TypeScript, Node.js e React',
        responsibilities: 'Arquitectura e entrega de aplicações web',
        applicationDeadline: '2020-01-15',
        isFeatured: true,
        status: 'PUBLISHED',
      },
    });
    assert.equal(editExpired.status, 200);

    const expiredPublic = await requestJson('GET', `/api/v1/jobs/${publishedSlug}`);
    assert.equal(expiredPublic.data.data.job.isExpired, true);
    assert.equal(expiredPublic.data.data.job.canApply, false);
    assert.equal(expiredPublic.data.data.job.applicationUrl, '');
  });

  it('impede eliminação de categoria associada a vagas e valida upload de imagem', async () => {
    const delCat = await requestJson('DELETE', `/api/v1/admin/categories/${categoryId}`, {
      cookie: adminCookie,
    });
    assert.equal(delCat.status, 409);

    // Upload de PNG válido (magic bytes 89 50 4E 47 0D 0A 1A 0A + padding)
    const pngBytes = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    ]);
    const form = new FormData();
    form.append('image', new Blob([pngBytes], { type: 'image/png' }), 'logo.png');

    const uploadRes = await fetch(`${baseUrl}/api/v1/uploads`, {
      method: 'POST',
      headers: {
        Cookie: adminCookie,
        'X-Requested-With': 'TuavagaApp',
      },
      body: form,
    });
    const uploadJson = (await uploadRes.json()) as any;
    assert.equal(uploadRes.status, 201);
    assert.ok(uploadJson.data.url.startsWith('/uploads/'));

    // Limpar ficheiro de teste carregado
    const uploadedFilePath = path.resolve(process.cwd(), uploadJson.data.url.replace(/^\//, ''));
    if (fs.existsSync(uploadedFilePath)) {
      fs.unlinkSync(uploadedFilePath);
    }
  });

  it('elimina vagas com sucesso', async () => {
    const d1 = await requestJson('DELETE', `/api/v1/admin/jobs/${draftJobId}`, {
      cookie: adminCookie,
    });
    assert.equal(d1.status, 200);

    const d2 = await requestJson('DELETE', `/api/v1/admin/jobs/${publishedJobId}`, {
      cookie: adminCookie,
    });
    assert.equal(d2.status, 200);
  });
});
