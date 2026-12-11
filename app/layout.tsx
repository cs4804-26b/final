import "./globals.css";
import Link from "next/link";

// The sidebar lives in app/page.tsx so a tweet click can open it.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
     <html lang="en">
      <body className="h-svh overflow-hidden">
        {children}
      </body>
      </html>
  );
}
