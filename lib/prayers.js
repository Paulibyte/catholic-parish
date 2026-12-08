import { q } from './db';
import { CATEGORIES } from './content/prayers.js';

/** All active prayers visible to a parish: shared library with parish overrides/additions on top. */
export async function listPrayers(parishId) {
  const rows = await q(
    `SELECT DISTINCT ON (key) id, parish_id, key, title, category, summary, body, body_la, audio_path, sort_order, is_active
     FROM prayers WHERE parish_id IS NULL OR parish_id = $1
     ORDER BY key, parish_id NULLS LAST`,
    [parishId]
  );
  return rows.filter((r) => r.is_active).sort((a, b) => a.sort_order - b.sort_order || a.title.localeCompare(b.title));
}

export async function prayerMap(parishId) {
  const list = await listPrayers(parishId);
  return Object.fromEntries(list.map((p) => [p.key, p]));
}

/**
 * Replace {t:'ref'} blocks with groups holding the referenced prayer's blocks.
 * Each group also carries `blocks_la` (Latin) when the prayer has a Latin version.
 */
export function expandBlocks(blocks, map, depth = 0) {
  return (blocks || []).flatMap((b) => {
    if (b.t !== 'ref') return [b];
    const p = map[b.key];
    if (!p || depth > 3) return [];
    return [{
      t: 'group', title: p.title, key: p.key, repeat: b.repeat || 1,
      blocks: expandBlocks(p.body, map, depth + 1),
      blocks_la: p.body_la ? expandBlocks(p.body_la, map, depth + 1) : null,
    }];
  });
}

/** A whole prayer as one untitled group, so the reader can switch it between English and Latin. */
export function prayerRoot(p, map) {
  return [{ t: 'group', title: null, key: p.key, repeat: 1, blocks: expandBlocks(p.body, map), blocks_la: p.body_la ? expandBlocks(p.body_la, map) : null }];
}

export const hasLatin = (blocks) => JSON.stringify(blocks).includes('"blocks_la":[');

export function groupedByCategory(list) {
  return CATEGORIES.map((c) => ({ ...c, items: list.filter((p) => p.category === c.key) }))
    .concat([{ key: 'parish', label: 'Parish Prayers', items: list.filter((p) => !CATEGORIES.some((c) => c.key === p.category)) }])
    .filter((c) => c.items.length);
}
