import NextAuth from "next-auth";
import { authOptions } from "@/lib/authOptions";

// authOptions는 src/lib/authOptions.js에서 단일 소스로 관리됩니다.
const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
