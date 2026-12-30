import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { env } from '../config/env.ts';
import { AppError } from '../middlewares/errorHandler.ts';

// Na Vercel o filesystem é só de leitura: /tmp é o único sítio gravável.
const UPLOADS_DIR = path.resolve(
  process.env.VERCEL ? '/tmp' : process.cwd(),
  'uploads'
);
const ALLOWED_MIMES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

function hasValidImageSignature(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

export function getUploadsDirectory(): string {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  return UPLOADS_DIR;
}

/**
 * Upload assinado direto para a API REST do Cloudinary (sem SDK).
 * Docs: https://cloudinary.com/documentation/upload_images#signed_upload
 */
async function uploadToCloudinary(file: {
  buffer: Buffer;
  mimetype: string;
  size: number;
}): Promise<string> {
  const { cloudName, apiKey, apiSecret } = env.cloudinary;

  const folder = 'tuavaga/jobs';
  const timestamp = Math.floor(Date.now() / 1000).toString();
  // Assinatura: parâmetros ordenados alfabeticamente (folder, timestamp) + api_secret
  const signature = crypto
    .createHash('sha1')
    .update(`folder=${folder}&timestamp=${timestamp}${apiSecret}`)
    .digest('hex');

  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(file.buffer)], { type: file.mimetype }), 'imagem');
  form.append('api_key', apiKey);
  form.append('timestamp', timestamp);
  form.append('signature', signature);
  form.append('folder', folder);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(30_000),
  });

  const body = (await res.json().catch(() => null)) as
    | { secure_url?: string; format?: string; error?: { message?: string } }
    | null;

  if (!res.ok || !body?.secure_url) {
    const msg = body?.error?.message || `Cloudinary respondeu ${res.status}.`;
    throw new AppError(`Falha ao enviar a imagem: ${msg}`, 502, 'CLOUDINARY_UPLOAD_FAILED');
  }

  const format = (body.format || '').toLowerCase();
  if (!['jpg', 'jpeg', 'png', 'webp'].includes(format)) {
    throw new AppError('Formato de imagem não suportado.', 400, 'INVALID_IMAGE_TYPE');
  }

  return body.secure_url;
}

export async function uploadImageAsset(file: {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}): Promise<{ url: string; provider: 'cloudinary' | 'local' }> {
  const ext = ALLOWED_MIMES[file.mimetype];
  if (!ext) {
    throw new AppError(
      'Formato de imagem não suportado. Utiliza JPG, PNG ou WebP.',
      400,
      'INVALID_IMAGE_TYPE'
    );
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new AppError('A imagem excede o limite máximo de 5 MB.', 400, 'FILE_TOO_LARGE');
  }

  if (!hasValidImageSignature(file.buffer, file.mimetype)) {
    throw new AppError(
      'O conteúdo do ficheiro não corresponde a uma imagem válida.',
      400,
      'INVALID_IMAGE_SIGNATURE'
    );
  }

  // 1. Cloudinary (produção)
  if (env.isCloudinaryConfigured) {
    const url = await uploadToCloudinary(file);
    return { url, provider: 'cloudinary' };
  }

  // 2. Armazenamento local seguro (fallback para desenvolvimento)
  const baseDir = getUploadsDirectory();
  const filename = `${crypto.randomUUID()}.${ext}`;
  const resolvedPath = path.resolve(baseDir, filename);

  if (!resolvedPath.startsWith(baseDir + path.sep)) {
    throw new AppError('Caminho de ficheiro inválido.', 400, 'INVALID_PATH');
  }

  fs.writeFileSync(resolvedPath, file.buffer);
  return {
    url: `/uploads/${filename}`,
    provider: 'local',
  };
}
