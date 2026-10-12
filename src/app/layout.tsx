import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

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
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <header className="site-header">
          <div className="site-header__inner">
            <a className="brand" href="#home" aria-label="Yakkalamulla Tea Factory home">
              <span className="brand__seal" aria-hidden="true">Y</span>
              <span className="brand__name">
                <span>Yakkalamulla</span>
                <span>Tea Factory</span>
              </span>
            </a>

            <nav className="desktop-nav" aria-label="Main navigation">
              <a href="#teas"> <b>Our teas</b> </a>
              <a href="#story"> <b>Our story</b> </a>
              <a href="#wholesale"> <b>Wholesale </b> </a>
            </nav>

            <a className="header-cta" href="#contact">Get in touch <span aria-hidden="true">↗</span></a>

            <details className="mobile-nav">
              <summary>Menu</summary>
              <nav aria-label="Mobile navigation">
                <a href="#teas">Our teas</a>
                <a href="#story">Our story</a>
                <a href="#wholesale">Wholesale</a>
                <a href="#contact">Get in touch</a>
              </nav>
            </details>
          </div>
        </header>

        {children}

        <footer className="site-footer">
          <a className="brand brand--footer" href="#home" aria-label="Yakkalamulla Tea Factory home">
            <span className="brand__seal" aria-hidden="true">Y</span>
            <span className="brand__name">
              <span>Yakkalamulla</span>
              <span>Tea Factory</span>
            </span>
          </a>
          <span className="footer-location">Yakkalamulla, Sri Lanka</span>
          <span className="footer-copyright">© 2026 Yakkalamulla Tea Factory</span>
        </footer>
      </body>
    </html>
  );
}
