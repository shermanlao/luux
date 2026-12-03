import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE, safeAdminNextPath, verifySessionValue } from '@/lib/admin-session';
import { redirectSameOrigin } from '@/lib/same-origin-redirect';
import { visitorKind } from '@shared/visitorKind';
import { buildProductHandleRedirectLocation } from '@shared/product-handle-redirects';
import { buildProductUploadRedirectLocation } from '@shared/product-image-upload-redirects';
import {
  buildLocaleStripLocation,
  buildWwwToApexLocation,
  firstForwardedHeader,
  publicOriginFromEnv,
  wwwApexHostFromRequest,
} from '@shared/www-to-apex';
import { isZhHkLocalePath } from '@shared/locale-prefix';

const API_ORIGIN = process.env.API_ORIGIN || 'http://127.0.0.1:3333';

function firstHeader(value: string | null): string {
  return (value || '').split(',')[0].trim();
}

function requestHost(request: NextRequest): string {
  return (
    firstForwardedHeader(request.headers.get('x-forwarded-host')) ||
    firstForwardedHeader(request.headers.get('host')) ||
    ''
  );
}

function safePublicRedirect(request: NextRequest, location: string | null): NextResponse | null {
  if (!location || !/^https?:\/\//i.test(location)) return null;
  return NextResponse.redirect(location, 301);
}

function localePrefixRedirect(request: NextRequest): NextResponse | null {
  const host = requestHost(request);
  if (!host) return null;
  const location = buildLocaleStripLocation(
    request.nextUrl.pathname,
    request.nextUrl.search,
    host,
    request.headers.get('x-forwarded-proto'),
    publicOriginFromEnv(),
  );
  return safePublicRedirect(request, location);
}

function productUploadRedirect(request: NextRequest): NextResponse | null {
  const host = requestHost(request);
  if (!host) return null;
  const location = buildProductUploadRedirectLocation(
    request.nextUrl.pathname,
    request.nextUrl.search,
    host,
    request.headers.get('x-forwarded-proto'),
    publicOriginFromEnv(),
  );
  return safePublicRedirect(request, location);
}

function productHandleRedirect(request: NextRequest): NextResponse | null {
  const host = requestHost(request);
  if (!host) return null;
  const location = buildProductHandleRedirectLocation(
    request.nextUrl.pathname,
    request.nextUrl.search,
    host,
    request.headers.get('x-forwarded-proto'),
    publicOriginFromEnv(),
  );
  return safePublicRedirect(request, location);
}

function wwwToApexRedirect(request: NextRequest): NextResponse | null {
  const host =
    firstForwardedHeader(request.headers.get('x-forwarded-host')) ||
    firstForwardedHeader(request.headers.get('host'));
  if (!host) return null;
  const apexHost = wwwApexHostFromRequest(host);
  if (!apexHost) return null;
  const location = buildWwwToApexLocation(
    request.nextUrl.pathname,
    request.nextUrl.search,
    apexHost,
    request.headers.get('x-forwarded-proto'),
    publicOriginFromEnv(),
  );
  if (!location) return null;
  return NextResponse.redirect(location, 301);
}

function isShopPage(pathname: string): boolean {
  if (!pathname.startsWith('/') || pathname.startsWith('/admin') || pathname.startsWith('/api') || pathname.startsWith('/_next')) {
    return false;
  }
  if (pathname.startsWith('/uploads') || pathname.startsWith('/images')) return false;
  if (pathname.includes('..') || pathname.length > 200) return false;
  if (/\.[a-z0-9]{1,8}$/i.test(pathname)) return false;
  return true;
}

function isDocumentGet(request: NextRequest): boolean {
  if (request.method !== 'GET') return false;
  const purpose = `${request.headers.get('purpose') || ''} ${request.headers.get('sec-purpose') || ''}`.toLowerCase();
  if (purpose.includes('prefetch')) return false;
  if (request.headers.get('next-router-prefetch')) return false;
  if (request.headers.get('x-middleware-prefetch') === '1') return false;
  if (request.headers.get('rsc') === '1') return false;
  const dest = (request.headers.get('sec-fetch-dest') || '').toLowerCase();
  if (dest && dest !== 'document') return false;
  return isShopPage(request.nextUrl.pathname);
}

function visitorAddress(request: NextRequest): string {
  const real = (request.headers.get('x-real-ip') || '').trim();
  const forwarded = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  return (real || forwarded).slice(0, 80);
}

async function countAutomatedVisit(request: NextRequest): Promise<void> {
  if (!isDocumentGet(request)) return;
  const userAgent = request.headers.get('user-agent') || '';
  if (visitorKind(userAgent) === 'Human') return;
  const path = request.nextUrl.pathname.split('?')[0].slice(0, 200);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-luux-agent': userAgent.slice(0, 400) || 'unknown',
  };
  const address = visitorAddress(request);
  if (address) headers['x-real-ip'] = address;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1500);
  try {
    await fetch(`${API_ORIGIN}/api/traffic`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ path }),
      signal: controller.signal,
      cache: 'no-store',
    });
  } catch {
    /* a missed automated view should not block the page */
  } finally {
    clearTimeout(timer);
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const apex = wwwToApexRedirect(request);
  if (apex) return apex;
  const upload = productUploadRedirect(request);
  if (upload) return upload;
  const locale = localePrefixRedirect(request);
  if (locale) return locale;
  const productHandle = productHandleRedirect(request);
  if (productHandle) return productHandle;
  if (!pathname.startsWith('/admin')) {
    await countAutomatedVisit(request);
    const response = NextResponse.next();
    if (isZhHkLocalePath(pathname)) {
      response.headers.set('x-luux-locale', 'zh-HK');
    }
    return response;
  }

  const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  const session = await verifySessionValue(token);

  if (pathname === '/admin/login' || pathname.startsWith('/admin/login/')) {
    const requested = safeAdminNextPath(request.nextUrl.searchParams.get('next') || '/admin');
    if (session) return redirectSameOrigin(request, requested);
    return redirectSameOrigin(request, '/account', new URLSearchParams({ next: requested }).toString());
  }

  if (!session) {
    const next = safeAdminNextPath(pathname);
    return redirectSameOrigin(request, '/account', new URLSearchParams({ next }).toString());
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin',
    '/admin/:path*',
    '/uploads/products/:path*',
    '/((?!_next/static|_next/image|api/|uploads/|images/|favicon.ico).*)',
  ],
};
