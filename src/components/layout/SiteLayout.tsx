// Shared presentation: public navigation, page content, appointment banner and footer.
import type { ReactNode } from "react";
import Navigation from "@/components/layout/Navigation";
import Footer from "@/components/layout/Footer";
import Closing from "@/components/home/Closing";
import { CLOSING } from "@/config/home-content";
import "@/app/editorial.css";
import "@/app/homepage.css";
import type { FooterContent, NavigationContent } from "@/types/content";
import type { HomeBlock } from "@/types/home";
export default function SiteLayout({ children, navigation, footer, closing = CLOSING, currentPath, embedded = false }: {
  children: ReactNode; navigation: NavigationContent; footer: FooterContent; closing?: HomeBlock | null; currentPath?: string; embedded?: boolean;
}) {
  const Main = embedded ? "div" : "main";
  return <div id="top" data-site-layout className="editorial-site flex min-h-screen min-w-0 flex-col">
    <Navigation content={navigation} contact={footer} currentPath={currentPath} />
    <Main id="main-content" data-site-main tabIndex={-1} className="min-w-0 flex-1 pt-32">
      {children}
      {closing && <Closing content={closing} />}
    </Main>
    <Footer content={footer} />
  </div>;
}
