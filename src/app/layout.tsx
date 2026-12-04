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
 * Default is Dark, the current deep green into black premium look. Light is
 * the white version, in the style of Daniel's landing page design. A saved
 * choice in localStorage wins. No system preference is used.
 */
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('leak-finder-theme');if(t!=='light'&&t!=='dark'){t='dark';}document.documentElement.setAttribute('data-theme',t);}catch(e){document.documentElement.setAttribute('data-theme','dark');}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700;800&family=Playfair+Display:ital,wght@0,500;0,600;1,500&display=swap"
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
