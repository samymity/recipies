import { Check, Plus, Share2, X } from 'lucide-react';
import { useState } from 'react';
import { addDays, shortDate, weekDays, weekName } from '../dates';
import { shareText } from '../device';
import { formatNeed, buildShoppingList, isBought, SECTIONS, shoppingText, type ShoppingItem } from '../shopping';
import { newId, updateShopping, useStore } from '../store';
import { Sheet, useToast } from '../ui';
import { WeekSwitch } from './WeekScreen';

export function ShoppingScreen({ week, now, setWeek, goWeek }: { week: string; now: string; setWeek: (w: string) => void; goWeek: () => void }) {
  const { recipes, plan, shopping } = useStore();
  const [extra, setExtra] = useState('');
  const [moving, setMoving] = useState<ShoppingItem | null>(null);
  const toast = useToast();

  // Meals already eaten need no shopping, so this week counts from today.
  const days = weekDays(week).filter((d) => d >= now || week > now || addDays(week, 6) < now);
  const items = buildShoppingList(plan, days, recipes, shopping.sections);
  const bought = shopping.bought[week] ?? {};
  const groups = SECTIONS.map((s) => [s, items.filter((i) => i.section === s)] as const).filter(([, list]) => list.length);
  const left = items.filter((i) => !isBought(i, bought[i.key]));
  const extrasLeft = shopping.extras.filter((e) => !e.done);

  const toggle = (item: ShoppingItem) =>
    void updateShopping((s) => {
      const forWeek = { ...s.bought[week] };
      if (isBought(item, forWeek[item.key])) delete forWeek[item.key];
      else forWeek[item.key] = item.need;
      return { ...s, bought: { ...s.bought, [week]: forWeek } };
    });

  const share = async () => {
    const lists = SECTIONS.map((s): [string, { name: string; amount: string }[]] => [
      s,
      left.filter((i) => i.section === s).map((i) => ({ name: i.name, amount: formatNeed(i.need) })),
    ]);
    lists.push(['Also buy', extrasLeft.map((e) => ({ name: e.name, amount: '' }))]);
    try {
      const result = await shareText(shoppingText(`Shopping for ${shortDate(days[0])} to ${shortDate(days.at(-1)!)}`, lists.filter(([, l]) => l.length)));
      if (result === 'copied') toast('List copied');
    } catch (e) {
      console.error(e);
      toast('The list could not be shared. Try again.');
    }
  };

  const total = left.length + extrasLeft.length;

  return (
    <main className="screen">
      <WeekSwitch week={week} now={now} setWeek={setWeek} />
      {items.length + shopping.extras.length > 0 && (
        <div className="title-row shop-head">
          <p>{total ? `${total} to buy` : 'Everything is bought'}</p>
          {total > 0 && (
            <button className="text-button" onClick={() => void share()}>
              <Share2 size={18} /> Share list
            </button>
          )}
        </div>
      )}
      {!items.length && (
        <div className="empty">
          <p>Nothing to buy for {weekName(week, now).toLowerCase()} yet. Plan some meals and their ingredients are added up here.</p>
          <button className="button" onClick={goWeek}>
            Plan the week
          </button>
        </div>
      )}
      {groups.map(([section, list]) => (
        <section key={section} className="shop-section">
          <h2>{section}</h2>
          <ul>
            {list.map((item) => {
              const ticked = isBought(item, bought[item.key]);
              const earlier = !ticked && bought[item.key] ? formatNeed(bought[item.key]) : '';
              return (
                <li key={item.key}>
                  <button className="shop-item" role="checkbox" aria-checked={ticked} onClick={() => toggle(item)}>
                    <span className="tick">{ticked && <Check size={18} strokeWidth={3} />}</span>
                    <span className="shop-name">{item.name}</span>
                    <b>{formatNeed(item.need)}</b>
                    {earlier && <small>You already bought {earlier}</small>}
                  </button>
                  <button className="shop-for" aria-label={`About ${item.name}`} onClick={() => setMoving(item)}>
                    {item.recipes.join(', ')}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <section className="shop-section">
        <h2>Also buy</h2>
        <ul>
          {shopping.extras.map((e) => (
            <li key={e.id} className="extra">
              <button
                className="shop-item"
                role="checkbox"
                aria-checked={e.done}
                onClick={() => void updateShopping((s) => ({ ...s, extras: s.extras.map((x) => (x.id === e.id ? { ...x, done: !x.done } : x)) }))}
              >
                <span className="tick">{e.done && <Check size={18} strokeWidth={3} />}</span>
                <span className="shop-name">{e.name}</span>
              </button>
              <button className="icon-button" aria-label={`Remove ${e.name}`} onClick={() => void updateShopping((s) => ({ ...s, extras: s.extras.filter((x) => x.id !== e.id) }))}>
                <X size={20} />
              </button>
            </li>
          ))}
        </ul>
        <form
          className="add-extra"
          onSubmit={(e) => {
            e.preventDefault();
            const name = extra.trim();
            if (!name) return;
            void updateShopping((s) => ({ ...s, extras: [...s.extras, { id: newId(), name, done: false }] }));
            setExtra('');
          }}
        >
          <input className="field" placeholder="Something else, such as soap" aria-label="Add something else to buy" value={extra} onChange={(e) => setExtra(e.target.value)} />
          <button className="icon-button filled" aria-label="Add to list">
            <Plus />
          </button>
        </form>
      </section>
      {moving && (
        <Sheet title={moving.name} onClose={() => setMoving(null)}>
          <p>For {moving.recipes.join(', ')}. Choose the part of the list it belongs in:</p>
          <div className="choices">
            {SECTIONS.map((s) => (
              <button
                key={s}
                aria-pressed={s === moving.section}
                onClick={() => {
                  void updateShopping((x) => ({ ...x, sections: { ...x.sections, [moving.key]: s } }));
                  setMoving(null);
                }}
              >
                {s}
              </button>
            ))}
          </div>
        </Sheet>
      )}
    </main>
  );
}
