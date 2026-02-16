import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

const handler = NextAuth({
    providers: [
        CredentialsProvider({
            name: "Credentials",
            credentials: {
                email: { label: "Email", type: "text" },
                password: { label: "Password", type: "password" }
            },
            async authorize(credentials) {
                // This is a mock implementation for demonstration.
                // In a real app, you would verify against a database.
                if (credentials.email && credentials.password) {
                    return {
                        id: "1",
                        name: credentials.email.split("@")[0],
                        email: credentials.email,
                        image: "https://api.dicebear.com/7.x/avataaars/svg?seed=" + credentials.email
                    };
                }
                return null;
            }
        }),
    ],
    pages: {
        signIn: "/login",
    },
    session: {
        strategy: "jwt",
    },
    callbacks: {
        async session({ session, token }) {
            if (token.sub) {
                session.user.id = token.sub;
            }
            return session;
        },
    },
    secret: process.env.NEXTAUTH_SECRET || "any-secret-for-now",
});

export { handler as GET, handler as POST };

