// Server component: native disclosure navigation works with keyboard and without JS.
import "@/components/layout/navigation.css";
import BrandLogo from "@/components/ui/BrandLogo";
import Image from "next/image";
import Link from "@/components/layout/PublicLink";
import NavIcon from "@/components/layout/NavIcon";
import ContactIcon from "@/components/ui/ContactIcon";
import NavigationBookingLink from "@/components/layout/NavigationBookingLink";
import NavigationItemLink from "@/components/layout/NavigationItemLink";
import NavigationShadow from "@/components/layout/NavigationShadow";
import NavigationLabel from "@/components/layout/NavigationLabel";
import type { FooterContent, NavigationContent } from "@/types/content";
export default function Navigation({ content, contact, currentPath }: { content: NavigationContent; contact?: FooterContent; currentPath?: string }) {
  return <>
    <a href="#main-content" className="skip-link">{content.skipLabel}</a>
    <NavigationShadow>
      {contact && <div className="reference-contactbar" data-cms-group="practice"><div>
        <a href={content.items.find(item => item.href === "/contact")?.href ?? content.brand.href}><ContactIcon kind="location" />{contact.locations?.[0]?.address ?? contact.address}</a>
        <p><ContactIcon kind="clock" />{contact.hours[0]}</p>
      </div></div>}
      <nav aria-label={content.label} className="navigation-pill" data-cms-group="navigation">
      <Link href={content.brand.href} aria-label={content.brand.label} className="brand-link"><BrandLogo /><span className="navigation-brand-copy"><NavigationLabel label={content.brand.label} />{content.tagline && <small data-cms-field="navigation.tagline"><NavigationLabel label={content.tagline} /></small>}</span></Link>
      <ul className="hidden items-center gap-2 xl:flex">
        {content.home && <li><NavigationItemLink className="navigation-link navigation-home" href={content.home.href} currentPath={currentPath}
          label={content.home.label} cmsField="navigation.home.label"><NavigationLabel label={content.home.label} /></NavigationItemLink></li>}
        {content.items.map((item, itemIndex) => <li key={item.href} className="relative">
          {item.previews?.length ? <details className="navigation-disclosure">
            <NavigationItemLink className="navigation-link cursor-pointer" href={item.href} currentPath={currentPath} disclosure>{item.label}<NavIcon dropdown /></NavigationItemLink>
            <div className="navigation-preview">
              <Link href={item.href} className="navigation-link">{content.viewAllLabel ?? item.label}</Link>
              {item.previews.map((preview, index) => <Link key={`${preview.href}-${index}`} href={preview.href} className="navigation-preview-card block rounded-card bg-surfaceTint p-4 text-primary">
                {preview.photo && <Image src={preview.photo} alt="" width={64} height={72} className="navigation-physician-photo" unoptimized referrerPolicy="no-referrer" />}<span className="navigation-preview-copy"><span>{preview.label}</span><span className="text-sm text-textSecondary">{preview.description}</span></span>
              </Link>)}
            </div>
          </details> : <NavigationItemLink href={item.href} currentPath={currentPath} label={item.label}
            cmsField={`navigation.items.${itemIndex}.label`}><NavigationLabel label={item.label} /><NavIcon /></NavigationItemLink>}
        </li>)}
      </ul>
      <div className="hidden xl:block"><NavigationBookingLink link={content.booking} /></div>
      <details className="navigation-mobile xl:hidden">
        <summary className="navigation-link hamburger-toggle cursor-pointer" aria-label={content.menuLabel}><span className="hamburger-icon" aria-hidden="true"><span /><span /><span /></span><span className="sr-only">{content.menuLabel}</span></summary>
        <div className="menu-backdrop" aria-hidden="true" />
        <ul className="navigation-mobile-panel">
          <li className="navigation-drawer-close"><button type="button" className="navigation-link" aria-label={`Close ${content.menuLabel.toLowerCase()}`} data-close-navigation><span aria-hidden="true">×</span></button></li>
          {content.home && <li><NavigationItemLink className="navigation-link navigation-home" href={content.home.href} currentPath={currentPath}>{content.home.label}</NavigationItemLink></li>}{content.items.map((item) => <li key={item.href}>
          {item.previews?.length ? <details className="mobile-submenu">
            <NavigationItemLink href={item.href} currentPath={currentPath} disclosure>{item.label}<NavIcon dropdown /></NavigationItemLink>
            <div className="mobile-submenu-links"><Link className="navigation-link" href={item.href}>{content.viewAllLabel ?? item.label}</Link>
              {item.previews.map((preview) => <Link key={preview.href} className="navigation-link" href={preview.href}>{preview.photo && <Image src={preview.photo} alt="" width={48} height={56} className="navigation-physician-photo" unoptimized referrerPolicy="no-referrer" />}<span>{preview.label}</span></Link>)}
            </div>
          </details> : <NavigationItemLink href={item.href} currentPath={currentPath}>{item.label}<NavIcon /></NavigationItemLink>}
        </li>)}
          <li className="navigation-drawer-booking"><NavigationBookingLink link={content.booking} /></li>
        </ul>
      </details>
    </nav></NavigationShadow>
  </>;
}
