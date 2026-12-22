import { Check, Plus } from 'lucide-react';
import { useState } from 'react';
import { weekdayShort } from '../dates';
import { SLOTS, slotKey } from '../plan';
import { addDish, newId, removeDish, saveRecipe, setDishServings, useStore } from '../store';
import type { Recipe, Slot } from '../types';
import { Photo, Sheet, Stepper } from '../ui';

/** Chooses the dishes for one meal. A dish that has no recipe yet can be added by name alone. */
export function DishPicker({ day, slot, onClose }: { day: string; slot: Slot; onClose: () => void }) {
  const { recipes, plan } = useStore();
  const [search, setSearch] = useState('');
  const key = slotKey(day, slot);
  const dishes = plan[key] ?? [];
  const label = SLOTS.find((s) => s.slot === slot)!.label.toLowerCase();
  const query = search.trim();
  const all = [...recipes.values()].sort((a, b) => a.name.localeCompare(b.name));
  const found = all.filter((r) => r.name.toLowerCase().includes(query.toLowerCase()));
  const exact = all.some((r) => r.name.toLowerCase() === query.toLowerCase());

  const create = async () => {
    const recipe: Recipe = { id: newId(), name: query, servings: 2, ingredients: [], steps: [], photoId: null, createdAt: Date.now() };
    await saveRecipe(recipe);
    await addDish(key, recipe);
    setSearch('');
  };

  return (
    <Sheet title={`${weekdayShort(day)} ${label}`} onClose={onClose}>
      <input className="field" type="search" placeholder="Search, or type a new dish" aria-label="Search recipes" value={search} onChange={(e) => setSearch(e.target.value)} />
      <ul className="picker">
        {found.map((r) => {
          const dish = dishes.find((d) => d.recipeId === r.id);
          return (
            <li key={r.id}>
              <button className="picker-dish" aria-pressed={!!dish} onClick={() => void (dish ? removeDish(key, dish.id) : addDish(key, r))}>
                <Photo photoId={r.photoId} className="thumb" />
                <span>{r.name}</span>
                <span className="tick">{dish && <Check size={18} strokeWidth={3} />}</span>
              </button>
              {dish && <Stepper label={`Servings of ${r.name}`} value={dish.servings} onChange={(n) => void setDishServings(key, dish.id, n)} />}
            </li>
          );
        })}
        {query && !exact && (
          <li>
            <button className="picker-dish new" onClick={() => void create()}>
              <Plus size={22} />
              <span>Add “{query}” as a new recipe</span>
            </button>
          </li>
        )}
        {!query && !all.length && <li className="hint">You have no recipes yet. Type the name of a dish to add it here, and fill in its ingredients later.</li>}
      </ul>
      <button className="button" onClick={onClose}>
        Done
      </button>
    </Sheet>
  );
}
