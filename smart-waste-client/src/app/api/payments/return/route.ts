import { NextResponse, type NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Gateway return endpoint: SSLCommerz POSTs payment results here. We redirect
 * (303) to the relevant customer result page with the identifiers needed for
 * server-side verification. The page itself never marks a payment paid.
 */
export async function POST(req: NextRequest) {
  return handleReturn(req);
}

export async function GET(req: NextRequest) {
  return handleReturn(req);
}

async function handleReturn(req: NextRequest) {
  const type = req.nextUrl.searchParams.get('type') || 'failed';
  const form = await req.formData().catch(() => null);
  const get = (key: string) =>
    (form?.get(key) as string | null) || req.nextUrl.searchParams.get(key) || '';

  const tranId = get('tran_id');
  const valId = get('val_id');
  const reason = get('failedreason') || get('error') || get('status') || '';

  const page =
    type === 'success'
      ? '/dashboard/payments/success'
      : type === 'cancelled'
        ? '/dashboard/payments/cancelled'
        : '/dashboard/payments/failed';

  const target = new URL(page, req.url);
  if (tranId) target.searchParams.set('tran_id', tranId);
  if (valId) target.searchParams.set('val_id', valId);
  if (reason) target.searchParams.set('reason', reason.slice(0, 200));

  return NextResponse.redirect(target, 303);
}
