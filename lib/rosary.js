import { MYSTERIES } from './content/prayers.js';

const ORD = ['First', 'Second', 'Third', 'Fourth', 'Fifth'];
const ref = (key, repeat) => ({ t: 'ref', key, ...(repeat ? { repeat } : {}) });

/**
 * Builds the full Rosary as reader blocks.
 * sets: array of mystery keys, e.g. ['joyful'] or all four for the complete 20-decade Rosary.
 * extras: optional parts chosen by the member — 'opening', 'memorare', 'st-michael'.
 */
export function buildRosary(sets, extras = []) {
  const b = [{ t: 'heading', v: 'Opening Prayers' }, ref('sign-of-the-cross')];
  if (extras.includes('opening')) b.push(ref('rosary-opening'));
  b.push(ref('apostles-creed'), ref('our-father'),
    { t: 'rubric', v: 'Three Hail Marys for an increase of faith, hope and charity.' },
    ref('hail-mary', 3), ref('glory-be'));

  const total = sets.filter((k) => MYSTERIES[k]).length * 5;
  let decade = 0;
  for (const key of sets) {
    const set = MYSTERIES[key];
    if (!set) continue;
    if (sets.length > 1) b.push({ t: 'heading', v: set.label, big: true });
    set.items.forEach((m, i) => {
      b.push({ t: 'heading', v: `The ${ORD[i]} ${set.label.replace('Mysteries', 'Mystery')}: ${m.title}` });
      b.push({ t: 'rubric', v: `Fruit of the mystery: ${m.fruit}. Read ${m.ref}.` });
      b.push({ t: 'text', v: m.med, meditation: true });
      b.push(ref('our-father'), ref('hail-mary', 10), ref('glory-be'), ref('fatima-prayer'));
      if (++decade < total) b.push({ t: 'interlude' }); // short hymn between decades (if set and enabled)
    });
  }

  b.push({ t: 'heading', v: 'Closing Prayers' }, ref('hail-holy-queen'), ref('rosary-closing-prayer'));
  if (extras.includes('memorare')) b.push(ref('memorare'));
  if (extras.includes('st-michael')) b.push(ref('st-michael'));
  b.push(ref('sign-of-the-cross'));
  return b;
}
