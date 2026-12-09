import { NextResponse } from 'next/server';

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function handleError(e: unknown) {
  if (e instanceof HttpError) return jsonError(e.message, e.status);
  console.error('[api] unexpected error:', e);
  return jsonError('Terjadi kesalahan pada server. Silakan coba lagi.', 500);
}
