import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/inter";
import "./globals.css";
import { ToastProvider } from "@/components/ToastProvider";

export const metadata = {
  title: "Warung Uleg Bu Watik | Sistem POS & Keuangan Internal",
  description:
    "Sistem informasi POS dan manajemen keuangan internal Warung Uleg Bu Watik, Ngaliyan, Semarang.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-[#F7F5EF] text-[#26352D] antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
