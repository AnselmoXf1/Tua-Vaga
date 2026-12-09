import { NextFunction, Request, Response } from 'express';
import { MulterError } from 'multer';
import { ZodError } from 'zod';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 400, code = 'BAD_REQUEST') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: err.message,
      code: err.code,
    });
    return;
  }

  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    res.status(400).json({
      success: false,
      error: firstIssue?.message || 'Dados inválidos enviados no pedido.',
      code: 'VALIDATION_ERROR',
      details: err.issues.map((i) => ({
        field: i.path.join('.'),
        message: i.message,
      })),
    });
    return;
  }

  if (err instanceof MulterError) {
    const msg =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'O ficheiro excede o tamanho máximo permitido de 5 MB.'
        : 'Erro no carregamento da imagem. Verifica o formato e o tamanho.';
    res.status(400).json({
      success: false,
      error: msg,
      code: 'UPLOAD_ERROR',
    });
    return;
  }

  console.error('Unhandled API Error:', err);
  res.status(500).json({
    success: false,
    error: 'Ocorreu um erro interno no servidor. Tenta novamente mais tarde.',
    code: 'INTERNAL_ERROR',
  });
}
