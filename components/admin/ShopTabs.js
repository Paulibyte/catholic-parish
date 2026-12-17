import Link from 'next/link';
export default function ShopTabs({ active, counts = {}, settings = true }) {
  const tabs = [['/admin/shop', `Orders${counts.prep ? ` (${counts.prep} to prepare)` : ''}`], ['/admin/shop/products', 'Items & stock'], ...(settings ? [['/admin/shop/settings', 'Settings']] : [])];
  return <div className="tabs">{tabs.map(([h, l]) => <Link key={h} href={h} className={`chip ${h === active ? 'on' : ''}`}>{l}</Link>)}</div>;
}
