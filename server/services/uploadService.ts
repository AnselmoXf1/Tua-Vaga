import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { env } from '../config/env.ts';
import { AppError } from '../middlewares/errorHandler.ts';

const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
const ALLOWED_MIMES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const EXT_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

function createS3Client(): S3Client {
  const s3 = env.s3;
  return new S3Client({
    region: s3.region,
    endpoint: s3.endpoint,
    credentials: {
      accessKeyId: s3.accessKeyId,
      secretAccessKey: s3.secretAccessKey,
    },
    forcePathStyle: true,
  });
}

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

export async function uploadImageAsset(file: {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}): Promise<{ url: string; provider: 'neon-s3' | 'local' }> {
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

  // 1. Neon S3-compatible Storage
  if (env.isS3Configured) {
    const s3 = env.s3;
    const client = createS3Client();
    const key = `${crypto.randomUUID()}.${ext}`;

    await client.send(
      new PutObjectCommand({
        Bucket: s3.bucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
        CacheControl: 'public, max-age=31536000, immutable',
      })
    );

    const url = s3.publicUrl
      ? `${s3.publicUrl}/${key}`
      : `/api/v1/uploads/media/${key}`;

    return {
      url,
      provider: 'neon-s3',
    };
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

export async function getS3MediaAsset(key: string): Promise<{ body: Buffer; contentType: string }> {
  if (!/^[a-f0-9-]{36}\.(jpg|png|webp)$/i.test(key)) {
    throw new AppError('Chave de imagem inválida.', 400, 'INVALID_MEDIA_KEY');
  }

  if (!env.isS3Configured) {
    throw new AppError('Armazenamento S3 não configurado.', 404, 'MEDIA_NOT_FOUND');
  }

  const client = createS3Client();
  const res = await client.send(
    new GetObjectCommand({
      Bucket: env.s3.bucket,
      Key: key,
    })
  );

  if (!res.Body) {
    throw new AppError('Imagem não encontrada.', 404, 'MEDIA_NOT_FOUND');
  }

  const bytes = await res.Body.transformToByteArray();
  const ext = key.split('.').pop()?.toLowerCase() || 'jpg';
  return {
    body: Buffer.from(bytes),
    contentType: res.ContentType || EXT_TO_MIME[ext] || 'application/octet-stream',
  };
}
