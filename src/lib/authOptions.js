import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import { custom } from "openid-client";

// Google OAuth 요청 타임아웃 설정 (네트워크 지연 대응)
custom.setHttpOptionsDefaults({
  timeout: 20000,
});

const providers = [
  GoogleProvider({
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    httpOptions: { timeout: 20000 },
  }),
];

// CredentialsProvider는 개발 환경에서만 활성화 (보안 위험 방지)
// 프로덕션에서는 Google OAuth만 사용
if (process.env.NODE_ENV === "development") {
  providers.push(
    CredentialsProvider({
      name: "개발 테스트 계정",
      credentials: {
        email: { label: "Email", type: "email", placeholder: "test@example.com" },
        name: { label: "Name", type: "text", placeholder: "Test User" },
      },
      async authorize(credentials) {
        if (!credentials?.email) return null;

        let user = await prisma.user.findUnique({
          where: { email: credentials.email },
        });

        if (!user) {
          user = await prisma.user.create({
            data: {
              email: credentials.email,
              name: credentials.name || "Test User",
            },
          });
        }
        return user;
      },
    })
  );
}

export const authOptions = {
  adapter: PrismaAdapter(prisma),
  providers,
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user }) {
      // 최초 로그인 시 user 객체가 존재 → DB의 실제 id를 토큰에 저장
      if (user) {
        token.userId = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (token.userId) {
        session.user.id = token.userId;
      } else if (token.sub) {
        session.user.id = token.sub;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
