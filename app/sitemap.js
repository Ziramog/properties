import connectDB from '@/config/database';
import Property from '@/models/Property';
import { SITE_URL } from '@/utils/siteUrl';

export default async function sitemap() {
  await connectDB();

  const properties = await Property.find({}).select('_id updatedAt').lean();

  const propertyUrls = properties.map((p) => ({
    url: `${SITE_URL}/properties/${p._id.toString()}`,
    lastModified: p.updatedAt ? new Date(p.updatedAt).toISOString() : new Date().toISOString(),
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const categoryUrls = [
    { url: `${SITE_URL}/properties?type=Casa`, priority: 0.7 },
    { url: `${SITE_URL}/properties?type=Departamento`, priority: 0.7 },
    { url: `${SITE_URL}/properties?type=D%C3%BAplex`, priority: 0.7 },
    { url: `${SITE_URL}/properties?type=Campo`, priority: 0.7 },
    { url: `${SITE_URL}/properties?type=Terreno`, priority: 0.7 },
    { url: `${SITE_URL}/properties?type=Inmueble+Comercial`, priority: 0.7 },
    { url: `${SITE_URL}/properties?operation=venta`, priority: 0.7 },
    { url: `${SITE_URL}/properties?operation=alquiler`, priority: 0.7 },
  ];

  const now = new Date().toISOString();

  return [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/properties`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/properties/map-all`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    ...categoryUrls.map((c) => ({
      url: c.url,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: c.priority,
    })),
    ...propertyUrls,
  ];
}
