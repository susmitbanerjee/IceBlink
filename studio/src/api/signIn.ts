/** Where Studio is served. */
const STUDIO = "/studio";

/** The sign-in page, remembering `returnTo` so sign-in can send the person back there. */
export function signInPath(returnTo: string): string {
  const url = new URL(`${STUDIO}/sign-in`, "http://studio.invalid");
  url.searchParams.set("next", safeReturnPath(returnTo));
  return `${url.pathname}${url.search}`;
}

/**
 * Where to go after signing in: `next` when it is a path inside Studio on this origin, and the
 * overview otherwise, so a crafted link can't send anyone to another site.
 */
export function safeReturnPath(next: string | null): string {
  if (
    next === null ||
    !next.startsWith(`${STUDIO}/`) ||
    next.startsWith(`${STUDIO}/sign-in`) ||
    next.includes("//")
  ) {
    return `${STUDIO}/`;
  }
  const url = new URL(next, "http://studio.invalid");
  if (url.origin !== "http://studio.invalid" || !url.pathname.startsWith(`${STUDIO}/`)) {
    return `${STUDIO}/`;
  }
  return `${url.pathname}${url.search}${url.hash}`;
}
