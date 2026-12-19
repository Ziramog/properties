import { SITE_URL } from '@/utils/siteUrl';

export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/'],
        disallow: [
          '/admin',
          '/api',
          '/profile',
          '/messages',
          '/properties/add',
          '/properties/*/edit',
          '/properties/saved',
          '/properties/search-results',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
