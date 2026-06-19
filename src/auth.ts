import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

/** Vercel sets VERCEL_URL without protocol; Auth.js needs a canonical URL for host checks in Edge middleware. */
function ensureVercelAuthUrl() {
  if (process.env.VERCEL !== "1") return;
  const base = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "";
  if (!base) return;
  if (!process.env.AUTH_URL?.trim()) process.env.AUTH_URL = base;
  if (!process.env.NEXTAUTH_URL?.trim()) process.env.NEXTAUTH_URL = base;
}

ensureVercelAuthUrl();

/** Auth.js requires a non-empty secret whenever `auth()` / middleware run. */
function resolveAuthSecret(): string {
  const fromEnv = (process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET)?.trim();
  if (fromEnv) return fromEnv;

  const fallback =
    "placeholder-auth-secret-min-32-chars-set-AUTH-SECRET-in-env";

  if (process.env.NODE_ENV === "production") {
    console.error(
      "[auth] AUTH_SECRET / NEXTAUTH_SECRET is not set. Define one in your host environment before handling real users.",
    );
  }

  return fallback;
}

function expectedUsername(): string {
  return (process.env.STAFF_USERNAME ?? "admin").trim() || "admin";
}

/** Production must set STAFF_PASSWORD. In development, defaults to "admin" if unset. */
function expectedPassword(): string | undefined {
  const fromEnv = process.env.STAFF_PASSWORD?.trim();
  if (fromEnv) return fromEnv;
  if (process.env.NODE_ENV !== "production") return "admin";
  return undefined;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt" },
  providers: [
    Credentials({
      name: "Staff",
      credentials: {
        username: { label: "Username" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        const user = expectedUsername();
        const pass = expectedPassword();
        if (!pass) return null;

        const u = String(credentials?.username ?? "").trim();
        const p = String(credentials?.password ?? "");
        if (u === user && p === pass) {
          return { id: "staff", name: user };
        }
        return null;
      },
    }),
  ],
  secret: resolveAuthSecret(),
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.name = user.name;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.name = (token.name as string) ?? session.user.name;
      }
      return session;
    },
  },
});
