import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCurrent } from '@/lib/auth';
import { one } from '@/lib/db';
import { fileUrl } from '@/lib/storage';
import { naira } from '@/lib/giving';
import AddToCart from '@/components/AddToCart';
import ShopCartLink from '@/components/ShopCartLink';

export const dynamic = 'force-dynamic';
export default async function Product({ params }) {
  const { parish } = await getCurrent();
  const p = await one('SELECT p.*, c.name AS category FROM shop_products p LEFT JOIN shop_categories c ON c.id = p.category_id WHERE p.id = $1 AND p.parish_id = $2 AND p.active', [Number(params.id) || 0, parish.id]);
  if (!p) notFound();
  const photos = (p.photos.length ? p.photos : [p.photo_path].filter(Boolean)).map(fileUrl);
  return (
    <div className="page">
      <div style={{ display: 'flex', alignItems: 'center' }}><Link href="/app/shop" className="small" style={{ flex: 1 }}>&lsaquo; Shop</Link><ShopCartLink pid={parish.id} /></div>
      {photos.length > 0 && <div className="shop-photos">{photos.map((u) => <img key={u} src={u} alt={p.name} />)}</div>}
      <h1 style={{ marginBottom: 2 }}>{p.name}</h1>
      {p.category && <div className="small muted">{p.category}</div>}
      <div style={{ fontSize: '1.4rem', fontWeight: 700, margin: '8px 0' }}>{naira(p.price_kobo)}</div>
      {p.description && <p style={{ whiteSpace: 'pre-wrap' }}>{p.description}</p>}
      <div className="card"><AddToCart pid={parish.id} product={{ id: p.id, variants: p.variants, stock: p.stock }} /></div>
    </div>
  );
}
