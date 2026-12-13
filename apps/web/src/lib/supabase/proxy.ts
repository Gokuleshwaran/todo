import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const AUTH_PAGES = new Set(['/login', '/signup']);
const SIGNED_IN_HOME = '/today';

/**
 * Runs before a page is rendered. Refreshes the Supabase session cookies and
 * keeps signed-out visitors out of the app pages (and signed-in users out of
 * the login and sign-up pages), so protected content is never sent.
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let signedIn = false;
  if (url && anonKey) {
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet, headers) => {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
          for (const [key, value] of Object.entries(headers)) {
            response.headers.set(key, value);
          }
        },
      },
    });

    // getClaims verifies the token; a cookie on its own is never trusted.
    const { data } = await supabase.auth.getClaims();
    signedIn = Boolean(data?.claims.sub);
  }

  const { pathname } = request.nextUrl;
  const onAuthPage = AUTH_PAGES.has(pathname);

  if (!signedIn && !onAuthPage) {
    return redirectTo(request, '/login', response);
  }
  if (signedIn && onAuthPage) {
    return redirectTo(request, SIGNED_IN_HOME, response);
  }
  return response;
}

function redirectTo(request: NextRequest, pathname: string, source: NextResponse): NextResponse {
  const target = request.nextUrl.clone();
  target.pathname = pathname;
  target.search = '';

  const redirect = NextResponse.redirect(target);
  // Keep any refreshed session cookies on the redirect.
  for (const cookie of source.cookies.getAll()) {
    redirect.cookies.set(cookie);
  }
  return redirect;
}
