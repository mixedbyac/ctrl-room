import { transferInfo, sizeText } from '@/lib/transferinfo';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const info = await transferInfo(params.id).catch(() => null);
  if (!info) return { title: 'Files', robots: { index: false, follow: false } };
  const title = info.expired ? `${info.title} · expired` : info.title;
  const description = info.expired ? `These files from ${info.who} have expired.` : `${info.files} file${info.files === 1 ? '' : 's'} · ${sizeText(info.bytes)} from ${info.who}`;
  const image = { url: `${SITE_URL}/og/xfer_${params.id}.jpg?v=2${info.ver}`, width: 1200, height: 630, alt: title, type: 'image/jpeg' };
  return {
    title, description, robots: { index: false, follow: false },
    openGraph: { title, description, type: 'website', siteName: 'CTRL ROOM', url: `${SITE_URL}/t/${params.id}`, images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image.url] },
  };
}

export default function Layout({ children }) { return children; }
