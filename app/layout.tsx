import "./globals.css";
export const metadata = {
  title: "Glide — PC Remote",
  description: "Pair your phone with your Windows PC for screen sharing, trackpad, keyboard and media controls.",
  icons: { icon: "/favicon.svg", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Glide", statusBarStyle: "default" }
};
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#090910" };
export default function Layout({children}: {children: React.ReactNode}) {
  return <html lang="en">
    <head>
      <link rel="manifest" href="/glide.webmanifest" crossOrigin="use-credentials" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <script src="/install-events.js" defer />
    </head>
    <body>{children}</body>
  </html>
}
