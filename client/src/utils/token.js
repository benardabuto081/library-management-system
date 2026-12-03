// UI-only helper: reads the role out of the JWT so we can show the right navigation.
// The backend verifies the signature and enforces authorization on every request.
export function decodeToken(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(payload), (c) => c.charCodeAt(0));
    const claims = JSON.parse(new TextDecoder().decode(bytes));
    if (claims.exp && claims.exp * 1000 < Date.now()) return null;
    return { id: claims.sub, email: claims.email, role: claims.role };
  } catch {
    return null;
  }
}