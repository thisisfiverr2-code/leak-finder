import type { Metadata } from "next";
import { APP_NAME, APP_DESCRIPTION } from "@/config";
import ChatBot from "@/components/ChatBot";
import "./globals.css";

export const metadata: Metadata = {
  title: `${APP_NAME}, Find where your coaching clients are falling off`,
  description: APP_DESCRIPTION,
};

/**
 * Theme is set before first paint, so there is no flash of the wrong theme.
 * Default is Light, the white version, in the style of Daniel's landing
 * page design. Dark is the deep green into black premium look, one tap
 * away on the toggle. A saved choice in localStorage wins. No system
 * preference is used.
 */
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('leak-finder-theme');if(t!=='light'&&t!=='dark'){t='light';}document.documentElement.setAttribute('data-theme',t);}catch(e){document.documentElement.setAttribute('data-theme','light');}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;0,9..144,700;1,9..144,400;1,9..144,500;1,9..144,600&family=Manrope:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen font-sans antialiased">
        {children}
        <ChatBot />
      </body>
    </html>
  );
}
