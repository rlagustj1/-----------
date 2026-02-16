import StyledComponentsRegistry from "@/lib/registry";
import ThemeClientProvider from "@/components/ThemeClientProvider";
import { AppWrapper } from "@/components/AppContext";
import Navigation from "@/components/Navigation";
import { AuthProvider } from "@/components/AuthProvider";

export const metadata = {
  title: "Antigravity - AI Report Assistant",
  description: "Next-gen AI powered research and writing tool",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <body>
        <StyledComponentsRegistry>
          <AuthProvider>
            <AppWrapper>
              <ThemeClientProvider>
                <Navigation />
                {children}
              </ThemeClientProvider>
            </AppWrapper>
          </AuthProvider>
        </StyledComponentsRegistry>
      </body>
    </html>
  );
}
