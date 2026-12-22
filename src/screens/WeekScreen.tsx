import { ChevronLeft, ChevronRight, Moon, Sunrise } from 'lucide-react';
import { useState } from 'react';
import { addDays, dayNumber, longDate, shortDate, weekDays, weekdayShort, weekName } from '../dates';
import { isWeekEmpty, SLOTS, slotKey } from '../plan';
import { copyPreviousWeek, useStore } from '../store';
import type { Slot } from '../types';
import { useToast } from '../ui';
import { DishPicker } from './DishPicker';

export function WeekSwitch({ week, now, setWeek }: { week: string; now: string; setWeek: (w: string) => void }) {
  return (
    <div className="week-switch">
      <button aria-label="Previous week" onClick={() => setWeek(addDays(week, -7))}>
        <ChevronLeft />
      </button>
      <div aria-live="polite">
        <h1>{weekName(week, now)}</h1>
        <p>
          {shortDate(week)} to {shortDate(addDays(week, 6))}
        </p>
      </div>
      <button aria-label="Next week" onClick={() => setWeek(addDays(week, 7))}>
        <ChevronRight />
      </button>
    </div>
  );
}

export function WeekScreen({ week, now, setWeek, openDay, goShopping }: { week: string; now: string; setWeek: (w: string) => void; openDay: (d: string) => void; goShopping: () => void }) {
  const { recipes, plan } = useStore();
  const [picking, setPicking] = useState<{ day: string; slot: Slot } | null>(null);
  const toast = useToast();
  const empty = isWeekEmpty(plan, week);

  return (
    <main className="screen">
      <WeekSwitch week={week} now={now} setWeek={setWeek} />
      <div className="week-head" aria-hidden>
        <span />
        <span>
          <Sunrise size={18} /> Morning
        </span>
        <span>
          <Moon size={16} /> Evening
        </span>
      </div>
      <ol className="week">
        {weekDays(week).map((day) => (
          <li key={day} className={day === now ? 'is-today' : day < now ? 'is-past' : undefined}>
            <button className="week-day" aria-label={`Open ${longDate(day)}`} onClick={() => openDay(day)}>
              <span>{weekdayShort(day)}</span>
              <b>{dayNumber(day)}</b>
            </button>
            {SLOTS.map(({ slot, label }) => {
              const names = (plan[slotKey(day, slot)] ?? []).flatMap((d) => recipes.get(d.recipeId)?.name ?? []);
              return (
                <button key={slot} className={`week-slot ${slot}`} aria-label={`${weekdayShort(day)} ${label.toLowerCase()}: ${names.join(', ') || 'nothing planned'}`} onClick={() => setPicking({ day, slot })}>
                  {names.length ? names.map((n, i) => <span key={i}>{n}</span>) : <i>Add</i>}
                </button>
              );
            })}
          </li>
        ))}
      </ol>
      {empty && !isWeekEmpty(plan, addDays(week, -7)) && (
        <button
          className="button quiet"
          onClick={() => {
            void copyPreviousWeek(week);
            toast('Copied the week before');
          }}
        >
          Copy the week before
        </button>
      )}
      {!empty && (
        <button className="button" onClick={goShopping}>
          See the shopping list
        </button>
      )}
      {picking && <DishPicker {...picking} onClose={() => setPicking(null)} />}
    </main>
  );
}
