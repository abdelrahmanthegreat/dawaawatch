import argon2 from "argon2";
import { errors, SignJWT, jwtVerify } from "jose";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import type { Role } from "@/lib/contracts";

const configuredSecret = process.env.JWT_SECRET;
if (!configuredSecret || configuredSecret.length < 32) {
  throw new Error("JWT_SECRET is required and must contain at least 32 characters; refusing to issue or verify tokens");
}
const secret = new TextEncoder().encode(configuredSecret);
const expiryMinutes = Number(process.env.JWT_EXPIRY_MIN || 60);
let dummyHashPromise: Promise<string> | undefined;

export type AuthUser = { username: string; role: Role; displayName: string };
export type AuthResult = { user: AuthUser; response?: never } | { user?: never; response: Response };

export async function verifyCredentials(username: string, password: string) {
  const result = await db.execute<AuthUser & { password_hash: string }>(sql`
    SELECT username, role, display_name, password_hash FROM users WHERE username = ${username} LIMIT 1
  `);
  const row = result.rows[0];
  if (!dummyHashPromise) dummyHashPromise = argon2.hash("invalid-user-timing-guard", { type: argon2.argon2id });
  const hash = row?.password_hash || await dummyHashPromise;
  const valid = await argon2.verify(hash, password).catch(() => false);
  if (!row || !valid) return null;
  return { username: row.username, role: row.role, displayName: row.displayName } as AuthUser;
}

export async function issueToken(user: AuthUser) {
  const access_token = await new SignJWT({ role: user.role, display_name: user.displayName })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.username)
    .setIssuedAt()
    .setIssuer("gpp-poc-dashboard")
    .setExpirationTime(`${expiryMinutes}m`)
    .sign(secret);
  return { access_token, token_type: "bearer" as const, expires_in: expiryMinutes * 60, role: user.role, username: user.username };
}

export async function authenticate(request: Request, roles?: Role[]): Promise<AuthResult> {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) {
    return { response: Response.json({ detail: "missing_token" }, { status: 401 }) };
  }
  try {
    const { payload } = await jwtVerify(header.slice(7), secret, { issuer: "gpp-poc-dashboard" });
    const user = { username: String(payload.sub), role: payload.role as Role, displayName: String(payload.display_name || payload.sub) };
    if (roles && !roles.includes(user.role)) {
      return { response: Response.json({ detail: "insufficient_role", required_roles: roles }, { status: 403 }) };
    }
    return { user };
  } catch (error) {
    const expired = error instanceof errors.JWTExpired;
    return { response: Response.json({ detail: expired ? "token_expired" : "invalid_token" }, { status: 401 }) };
  }
}
