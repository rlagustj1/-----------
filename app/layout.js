import "./globals.css";
import StyledComponentsRegistry from "@/lib/registry";
import ThemeClientProvider from "@/components/ThemeClientProvider";

export const metadata = {
  title: "Antigravity - AI Report Assistant",
  description: "Next-gen AI powered research and writing tool",
};

import { AppWrapper } from "@/components/AppContext";

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>
        <StyledComponentsRegistry>
          <AppWrapper>
            <ThemeClientProvider>{children}</ThemeClientProvider>
          </AppWrapper>
        </StyledComponentsRegistry>
      </body>
    </html>
  );
}
