import { pageCanonicalUrl } from '@/lib/seo';

export default function LocaleUrlHead({ path }: { path: string }) {
  const href = pageCanonicalUrl(path);
  return (
    <>
      <link rel="canonical" href={href} />
      <meta property="og:url" content={href} />
    </>
  );
}