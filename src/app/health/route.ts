// ============================================================
// Health check endpoint for ALB at /health
// Returns 200 OK when the application is healthy
// ============================================================

import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({ status: 'ok', timestamp: new Date().toISOString() }, { status: 200 });
}

