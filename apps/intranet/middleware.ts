import { NextRequest, NextResponse } from "next/server";

const INACTIVITY_TIMEOUT = 15 * 60 * 1000; // 15 min

export function middleware(request: NextRequest) {
  const sessionToken = request.cookies.get("session")?.value;
  
  if (!sessionToken) {
    if (request.nextUrl.pathname !== "/auth/login") {
      return NextResponse.redirect(new URL("/auth/login", request.url));
    }
  }

  const response = NextResponse.next();
  
  // Check inactivity
  const lastActivity = request.cookies.get("lastActivity")?.value;
  if (lastActivity && Date.now() - parseInt(lastActivity) > INACTIVITY_TIMEOUT) {
    response.cookies.delete("session");
    return NextResponse.redirect(new URL("/auth/login?expired=true", request.url));
  }

  response.cookies.set("lastActivity", Date.now().toString(), { maxAge: INACTIVITY_TIMEOUT / 1000 });
  return response;
}

export const config = { matcher: ["/ma-fiche", "/presences", "/tableau-de-bord"] };
