import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Directly — AI Job Search",
  description: "Upload your resume, find jobs, tailor applications.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
