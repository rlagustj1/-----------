import StyledComponentsRegistry from "@/lib/registry";
import { AppWrapper } from "@/components/provider/AppContext";
import Navigation from "@/components/common/Navigation";
import { AuthProvider } from "@/components/provider/AuthProvider";
import M3Config from "@/components/provider/M3Config";
import GlobalStyleProvider from "@/components/provider/GlobalStyleProvider";
import "./globals.css";

export const metadata = {
  title: "Originex",
  // description: "",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <link
          rel="stylesheet"
          as="style"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/icon?family=Material+Icons+Outlined&display=block"
        />
      </head>

      <body suppressHydrationWarning>
        <StyledComponentsRegistry>
          <AuthProvider>
            <AppWrapper>
              <M3Config />

              <GlobalStyleProvider>
                <Navigation />
                {children}
              </GlobalStyleProvider>
            </AppWrapper>
          </AuthProvider>
        </StyledComponentsRegistry>
      </body>
    </html>
  );
}
