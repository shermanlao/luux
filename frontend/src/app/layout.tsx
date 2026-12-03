import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Inter } from 'next/font/google';
import './globals.css';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ChatWidget from '@/components/shop/ChatWidget';
import CookieBar from '@/components/layout/CookieBar';
import TrafficBeacon from '@/components/layout/TrafficBeacon';
import SaveNotice from '@/components/ui/SaveNotice';
import { CartProvider } from '@/lib/cart';
import { CurrencyProvider } from '@/lib/currency';
import { loadSite, siteOrigin } from '@/lib/api';
import type { SitePayload } from '@/lib/types';

const inter = Inter({ subsets: ['latin'] });

const fallbackSite: SitePayload = {
  site: {
    company_name: 'LUUX',
    slogan: 'Shop our latest arrivals.',
    hero_heading: 'Illuminate your space',
    hero_subheading: 'Embrace elegance through modern lighting design.',
    hero_image: '/uploads/site/hero.jpg',
    hero_cta_label: 'Shop now',
    hero_cta_href: '/collections/pendant',
    featured_heading: 'Featured products',
    featured_handles: [],
    story_heading: '',
    story_body: '',
    shop_heading: 'Our shop',
    shop_body: '',
    sanctuary_heading: '',
    newsletter_heading: 'Join our community',
    newsletter_body: 'Subscribe for exclusive insights and design tips.',
    contact_email: 'hello@luuxmart.com',
    contact_phone: '+852 6898 8613',
    contact_address: 'Hong Kong',
    facebook_url: '',
    instagram_url: '',
    threads_url: '',
    pinterest_url: '',
    seo_title: 'LUUX',
    seo_description: 'Modern lighting for living spaces.',
    logo: '/images/luux-logo.jpg',
    logo_icon: '/images/luux-mark.jpg',
    cookie_notice:
      'We use a login cookie and keep your cart in this browser. A campaign link is remembered for 30 days so an order can be tied to that post. We do not use advertising cookies. Allow or Reject is remembered for this network.',
  },
  collections: [],
};

export async function generateMetadata(): Promise<Metadata> {
  let payload = fallbackSite;
  try {
    payload = await loadSite();
  } catch {
    /* API may be starting */
  }
  return {
    metadataBase: new URL(siteOrigin()),
    title: { default: payload.site.seo_title || 'LUUX', template: `%s – ${payload.site.company_name}` },
    description: payload.site.seo_description,
    icons: {
      icon: payload.site.logo_icon || '/images/luux-mark.jpg',
      shortcut: '/favicon.ico',
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let payload = fallbackSite;
  try {
    payload = await loadSite();
  } catch {
    /* keep defaults */
  }
  const headerStore = await headers();
  const locale = headerStore.get('x-luux-locale') === 'zh-HK' ? 'zh-HK' : 'en';

  return (
    <html lang={locale}>
      <body className={`${inter.className} bg-white text-[#12080c]`}>
        <CurrencyProvider>
          <CartProvider>
            <Header collections={payload.collections} logo={payload.site.logo} />
            {payload.site.slogan ? (
              <p className="bg-[#e1e1e1] px-4 py-3 text-center text-sm">{payload.site.slogan}</p>
            ) : null}
            <main className="min-h-[70vh] min-w-0 overflow-x-clip">{children}</main>
            <Footer site={payload.site} />
            <CookieBar />
            <ChatWidget />
            <TrafficBeacon />
            <SaveNotice />
          </CartProvider>
        </CurrencyProvider>
      </body>
    </html>
  );
}
