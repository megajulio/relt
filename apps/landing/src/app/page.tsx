import type { Metadata } from 'next';
import LandingV2 from '../components/landing/LandingV2';
import { translate } from '@/i18n';
import { getActiveLocale } from '@/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getActiveLocale();
  const title = translate(locale, 'landing.meta.title');
  const description = translate(locale, 'landing.meta.description');

  return {
    title,
    description,
    // ORDEN-84 · parte A: la home es la única URL del sitemap y su canonical.
    alternates: { canonical: '/' },
    // Sin `images`: el asset de 1200×630 todavía no existe y no se inventa.
    openGraph: {
      type: 'website',
      siteName: 'Relt',
      url: '/',
      title,
      description,
    },
  };
}

export default function HomePage() {
  return <LandingV2 />;
}
