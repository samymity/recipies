import { ArrowLeft, CalendarPlus, Check, Pencil } from 'lucide-react';
import { useState } from 'react';
import { addDays, longDate, weekdayShort, dayNumber } from '../dates';
import { useBack, useKeepAwake } from '../device';
import { SLOTS, slotKey } from '../plan';
import { formatQty } from '../quantity';
import { addDish, removeDish, useStore } from '../store';
import { Photo, Sheet, Stepper } from '../ui';

function PlanSheet({ id, now, onClose }: { id: string; now: string; onClose: () => void }) {
  const { recipes, plan } = useStore();
  const recipe = recipes.get(id)!;
  return (
    <Sheet title={`When will you make ${recipe.name}?`} onClose={onClose}>
      <ol className="week plan-days">
        {Array.from({ length: 14 }, (_, i) => addDays(now, i)).map((day) => (
          <li key={day} className={day === now ? 'is-today' : undefined}>
            <span className="week-day">
              <span>{weekdayShort(day)}</span>
              <b>{dayNumber(day)}</b>
            </span>
            {SLOTS.map(({ slot, label }) => {
              const key = slotKey(day, slot);
              const dish = plan[key]?.find((d) => d.recipeId === id);
              return (
                <button key={slot} className={`week-slot ${slot}`} aria-pressed={!!dish} aria-label={`${longDate(day)}, ${label.toLowerCase()}`} onClick={() => void (dish ? removeDish(key, dish.id) : addDish(key, recipe))}>
                  <span>{label}</span>
                  {dish && <Check size={20} strokeWidth={3} />}
                </button>
              );
            })}
          </li>
        ))}
      </ol>
      <button className="button" onClick={onClose}>
        Done
      </button>
    </Sheet>
  );
}

export function RecipeScreen({ id, servings: planned, now, onBack, onEdit }: { id: string; servings?: number; now: string; onBack: () => void; onEdit: () => void }) {
  const recipe = useStore().recipes.get(id);
  const [servings, setServings] = useState(planned ?? recipe?.servings ?? 1);
  const [done, setDone] = useState<ReadonlySet<number>>(new Set());
  const [planning, setPlanning] = useState(false);
  useBack(onBack);
  useKeepAwake();

  if (!recipe) return null;

  const toggle = (i: number) =>
    setDone((d) => {
      const next = new Set(d);
      if (!next.delete(i)) next.add(i);
      return next;
    });

  return (
    <main className="screen page">
      <div className="page-bar">
        <button className="icon-button" aria-label="Back" onClick={onBack}>
          <ArrowLeft />
        </button>
        <button className="icon-button" aria-label="Edit recipe" onClick={onEdit}>
          <Pencil size={20} />
        </button>
      </div>
      {recipe.photoId && <Photo photoId={recipe.photoId} className="hero-photo" />}
      <h1>{recipe.name}</h1>
      <button className="button" onClick={() => setPlanning(true)}>
        <CalendarPlus size={20} /> Add to plan
      </button>

      <div className="title-row">
        <h2>Ingredients</h2>
        {recipe.ingredients.length > 0 && <Stepper label="Servings" value={servings} onChange={setServings} />}
      </div>
      {recipe.ingredients.length ? (
        <ul className="ingredients">
          {recipe.ingredients.map((i) => (
            <li key={i.id}>
              <span>{i.name}</span>
              <b>{i.qty === null ? 'to taste' : formatQty((i.qty * servings) / recipe.servings, i.unit)}</b>
            </li>
          ))}
        </ul>
      ) : (
        <p className="hint">No ingredients yet. Add them so they reach your shopping list.</p>
      )}

      <h2>Steps</h2>
      {recipe.steps.length ? (
        <ol className="steps">
          {recipe.steps.map((step, i) => (
            <li key={i}>
              <button aria-pressed={done.has(i)} onClick={() => toggle(i)}>
                <b>{done.has(i) ? <Check size={20} strokeWidth={3} aria-label="Done" /> : i + 1}</b>
                <span>{step}</span>
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <p className="hint">No steps yet.</p>
      )}
      {(!recipe.ingredients.length || !recipe.steps.length) && (
        <button className="button quiet" onClick={onEdit}>
          Fill in the recipe
        </button>
      )}
      {planning && <PlanSheet id={id} now={now} onClose={() => setPlanning(false)} />}
    </main>
  );
}
