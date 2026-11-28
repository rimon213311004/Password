import "./globals.css";

export const metadata = {
  title: "Vaultly — Your passwords, beautifully secure",
  description: "A private, encrypted home for all your passwords."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
