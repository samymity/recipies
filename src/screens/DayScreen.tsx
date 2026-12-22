import { Download, Moon, Plus, Sunrise } from 'lucide-react';
import { useState } from 'react';
import { dayNumber, longDate, weekDays, weekdayShort, weekStart } from '../dates';
import type { Page } from '../App';
import { useInstall } from '../device';
import { SLOTS, slotKey } from '../plan';
import { useStore } from '../store';
import type { Slot } from '../types';
import { Photo } from '../ui';
import { DishPicker } from './DishPicker';

export function DayScreen({ day, now, setDay, open }: { day: string; now: string; setDay: (d: string) => void; open: (p: Page) => void }) {
  const { recipes, plan } = useStore();
  const [picking, setPicking] = useState<Slot | null>(null);

  const install = useInstall();

  return (
    <main className="screen day-screen">
      <div className="title-row">
        <h1>{day === now ? 'Today' : longDate(day)}</h1>
        {install && (
          <button className="button install" onClick={install}>
            <Download size={20} /> Install app
          </button>
        )}
      </div>
      <div className="day-strip" role="group" aria-label="Day">
        {weekDays(weekStart(day)).map((d) => (
          <button key={d} aria-pressed={d === day} aria-label={longDate(d)} className={d === now ? 'is-today' : undefined} onClick={() => setDay(d)}>
            <span>{weekdayShort(d)}</span>
            <b>{dayNumber(d)}</b>
          </button>
        ))}
      </div>
      <div className="meals">
        {SLOTS.map(({ slot, label }) => {
          const dishes = plan[slotKey(day, slot)] ?? [];
          return (
            <section key={slot} className={`meal ${slot}`}>
              <header>
                {slot === 'morning' ? <Sunrise size={26} /> : <Moon size={24} />}
                <h2>{label}</h2>
                <button onClick={() => setPicking(slot)} aria-label={`Change ${label.toLowerCase()} dishes`}>
                  {dishes.length ? 'Change' : <Plus size={24} />}
                </button>
              </header>
              {dishes.length ? (
                <ul>
                  {dishes.map((dish) => {
                    const recipe = recipes.get(dish.recipeId);
                    return (
                      recipe && (
                        <li key={dish.id}>
                          <button className="dish" onClick={() => open({ type: 'recipe', id: recipe.id, servings: dish.servings })}>
                            <Photo photoId={recipe.photoId} className="dish-photo" />
                            <span>
                              <strong>{recipe.name}</strong>
                              {recipe.ingredients.length ? `For ${dish.servings}` : 'Ingredients not added yet'}
                            </span>
                          </button>
                        </li>
                      )
                    );
                  })}
                </ul>
              ) : (
                <button className="meal-empty" onClick={() => setPicking(slot)}>
                  Choose what to cook
                </button>
              )}
            </section>
          );
        })}
      </div>
      {picking && <DishPicker day={day} slot={picking} onClose={() => setPicking(null)} />}
    </main>
  );
}
