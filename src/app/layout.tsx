
import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { Geist, Geist_Mono } from "next/font/google";
import CustomerAccountLink from "./customer-account-link";
import "./globals.css";

// Site-wide font variables; CSS eke shared typography walata use wenawa.
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Yakkalamulla Tea Factory | Ceylon Tea",
  description:
    "Discover Yakkalamulla Tea Factory, explore our Ceylon tea range, and connect with us for wholesale enquiries.",
  icons: {
    icon: "/yakkalamulla-tea-mark.png",
  },
};

type RootLayoutProps = {
  children: ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <body>
        {/* Site eke siyalu pages walata common header eka. */}
        <header className="site-header">
          <div className="site-header__inner">

            {/* Home page ekata link wena factory logo saha nama. */}
            <Link
              className="brand"
              href="/"
              aria-label="Yakkalamulla Tea Factory home"
            >
              <Image
                className="brand__seal"
                src="/yakkalamulla-tea-mark.png"
                alt=""
                width={52}
                height={52}
                priority
              />

              <span className="brand__name">
                <span>Yakkalamulla</span>
                <span>Tea Factory</span>
              </span>
            </Link>

            {/* Desktop screen walata main navigation links. */}
            <nav className="desktop-nav" aria-label="Main navigation">
              <Link href="/our-teas">
                <b>Our teas</b>
              </Link>

              <Link href="/our-story">
                <b>Our story</b>
              </Link>

              <Link href="/wholesale">
                <b>Wholesale</b>
              </Link>
            </nav>

            <CustomerAccountLink />

            {/* Chuti screen walata expand karana navigation menu eka. */}
            <details className="mobile-nav">
              <summary>Menu</summary>

              <nav aria-label="Mobile navigation">
                <Link href="/our-teas">Our teas</Link>
                <Link href="/our-story">Our story</Link>
                <Link href="/wholesale">Wholesale</Link>
                <Link href="/#contact">Get in touch</Link>
              </nav>
            </details>

          </div>
        </header>

        {/* Current route eke page content eka me thanata render wenawa. */}
        <main>
          {children}
        </main>

        {/* Siyalu pages walata common footer details. */}
        <footer className="site-footer">

          {/* Footer eke home link saha factory logo eka. */}
          <Link
            className="brand brand--footer"
            href="/"
            aria-label="Yakkalamulla Tea Factory home"
          >
            <Image
              className="brand__seal"
              src="/yakkalamulla-tea-mark.png"
              alt=""
              width={44}
              height={44}
            />

            <span className="brand__name">
              <span>Yakkalamulla</span>
              <span>Tea Factory</span>
            </span>
          </Link>

          <span className="footer-location">
            Yakkalamulla, Sri Lanka
          </span>

          <Link className="footer-admin-link" href="/admin">
            Admin login
          </Link>

          <span className="footer-copyright">
            © 2026 Yakkalamulla Tea Factory
          </span>

        </footer>
      </body>
    </html>
  );
}
