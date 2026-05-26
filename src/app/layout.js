import StyledComponentsRegistry from "@/lib/registry";
import { AppWrapper } from "@/components/provider/AppContext";
import Navigation from "@/components/common/Navigation";
import { AuthProvider } from "@/components/provider/AuthProvider";
import M3Config from "@/components/provider/M3Config";
import GlobalStyleProvider from "@/components/provider/GlobalStyleProvider";
import "./globals.css";

export const metadata = {
  title: "Originex",
  description: "고등학생을 위한 AI 기반 탐구보고서 작성 플랫폼. 실시간 협업, AI 첨삭, 개요 추천 기능을 제공합니다.",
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
