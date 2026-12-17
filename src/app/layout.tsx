import type { Metadata, Viewport } from "next";
import { Public_Sans } from "next/font/google";
import { I18nProvider } from "@/lib/i18n/provider";
import { ToastProvider } from "@/components/ui/toast";
import "./globals.css";

const publicSans = Public_Sans({
  subsets: ["latin"],
  variable: "--font-public-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Veterinary Khata",
    template: "%s · Veterinary Khata",
  },
  description:
    "Animal records, farm activities and timely reminders in one easy-to-use application.",
  applicationName: "Veterinary Khata",
  appleWebApp: {
    capable: true,
    title: "Livestock",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#0e4f54",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${publicSans.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      {/* Browser extensions (e.g. ColorZilla) add attributes to <body>. */}
      <body className="min-h-full" suppressHydrationWarning>
        <I18nProvider>
          <ToastProvider>{children}</ToastProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
