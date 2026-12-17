import { q } from '@/lib/db';
import { fileUrl } from '@/lib/storage';
import { shopPage } from '@/lib/shopAdmin';
import ShopTabs from '@/components/admin/ShopTabs';
import ProductEditor from '@/components/admin/ProductEditor';

export const dynamic = 'force-dynamic';
export default async function Products({ searchParams }) {
  const { parish, role, counts } = await shopPage();
  const [cats, products] = await Promise.all([
    q('SELECT id, name, icon FROM shop_categories WHERE parish_id = $1 ORDER BY sort_order, id', [parish.id]),
    q(`SELECT p.*, (SELECT COALESCE(SUM(i.qty), 0)::int FROM shop_order_items i JOIN shop_orders o ON o.id = i.order_id WHERE i.product_id = p.id AND o.status IN ('paid','ready','completed')) AS sold
       FROM shop_products p WHERE p.parish_id = $1 ORDER BY p.active DESC, p.sort_order, p.name`, [parish.id]),
  ]);
  return (
    <>
      <h1>Parish Shop</h1>
      <ShopTabs active="/admin/shop/products" counts={counts} settings={role !== 'shop'} />
      <ProductEditor cats={cats} editId={Number(searchParams?.edit) || null}
        products={products.map((p) => ({ id: p.id, name: p.name, description: p.description || '', price: Number(p.price_kobo) / 100, stock: p.stock ?? '', variants: p.variants.join(', '),
          photos: p.photos.length ? p.photos : [p.photo_path].filter(Boolean), photoUrls: (p.photos.length ? p.photos : [p.photo_path].filter(Boolean)).map(fileUrl),
          category_id: p.category_id || '', featured: p.featured, active: p.active, sort_order: p.sort_order, sold: p.sold }))} />
    </>
  );
}
