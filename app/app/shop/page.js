import Link from 'next/link';
import { getCurrent } from '@/lib/auth';
import { q } from '@/lib/db';
import { fileUrl } from '@/lib/storage';
import { naira } from '@/lib/giving';
import { ensureCategories, shopSettings } from '@/lib/shop';
import ShopCartLink from '@/components/ShopCartLink';

export const dynamic = 'force-dynamic';
export default async function Shop({ searchParams }) {
  const { parish } = await getCurrent();
  const s = shopSettings(parish);
  await ensureCategories(parish.id);
  const cat = Number(searchParams?.cat) || null;
  const term = String(searchParams?.q || '').trim().slice(0, 60);
  const cats = await q(`SELECT c.id, c.name, c.icon FROM shop_categories c WHERE c.parish_id = $1 AND EXISTS (SELECT 1 FROM shop_products p WHERE p.category_id = c.id AND p.active) ORDER BY c.sort_order, c.id`, [parish.id]);
  const products = await q(`SELECT id, name, price_kobo, stock, photo_path, featured FROM shop_products WHERE parish_id = $1 AND active
    AND ($2::int IS NULL OR category_id = $2) AND ($3 = '' OR name ILIKE '%' || $3 || '%' OR description ILIKE '%' || $3 || '%')
    ORDER BY featured DESC, sort_order, name LIMIT 200`, [parish.id, cat, term]);
  return (
    <div className="page">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <h1 style={{ flex: 1 }}>Parish Shop</h1>
        <ShopCartLink pid={parish.id} />
      </div>
      {!s.on ? <p className="muted">The shop is closed at the moment.</p> : <>
        <form action="/app/shop" style={{ marginBottom: 10 }}><input name="q" defaultValue={term} placeholder={"Search Bibles, rosaries, missals\u2026"} />{cat && <input type="hidden" name="cat" value={cat} />}</form>
        {cats.length > 0 && <div className="tabs" style={{ marginBottom: 12 }}>
          <Link href="/app/shop" className={`chip ${!cat ? 'on' : ''}`}>All</Link>
          {cats.map((c) => <Link key={c.id} href={`/app/shop?cat=${c.id}`} className={`chip ${c.id === cat ? 'on' : ''}`}>{c.icon} {c.name}</Link>)}
        </div>}
        {products.length ? <div className="shop-grid">
          {products.map((p) => (
            <Link key={p.id} href={`/app/shop/${p.id}`} className="shop-card">
              <div className="ph">{p.photo_path ? <img src={fileUrl(p.photo_path)} alt="" loading="lazy" /> : <span>{'\u271D'}</span>}{p.stock === 0 && <em>Sold out</em>}</div>
              <div className="nm">{p.name}</div>
              <div className="pr">{naira(p.price_kobo)}</div>
            </Link>
          ))}
        </div> : <p className="muted">{term ? 'Nothing matches your search.' : 'No items yet. The parish will add them soon.'}</p>}
        <p style={{ marginTop: 16 }}><Link href="/app/shop/orders">My orders &rsaquo;</Link></p>
      </>}
    </div>
  );
}
