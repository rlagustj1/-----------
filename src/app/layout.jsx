import StyledComponentsRegistry from "@/lib/registry";
import GlobalStyleProvider from "@/components/provider/GlobalStyleProvider";
import { AppWrapper } from "@/components/provider/AppContext";
import Navigation from "@/components/common/Navigation";
import { AuthProvider } from "@/components/provider/AuthProvider";
import M3Config from "@/components/provider/M3Config";
import "mdui/mdui.css";

export const metadata = {
  title: "Antigravity - AI Report Assistant",
  description: "Next-gen AI powered research and writing tool",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@dist/web/static/pretendard.css"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/icon?family=Material+Icons+Outlined&display=block"
        />
      </head>

      <body>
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
