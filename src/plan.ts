import { addDays, weekDays } from './dates';
import type { Plan, PlannedDish, Slot } from './types';

export const SLOTS: { slot: Slot; label: string }[] = [
  { slot: 'morning', label: 'Morning' },
  { slot: 'evening', label: 'Evening' },
];

export const slotKey = (day: string, slot: Slot) => `${day}|${slot}`;

export const isWeekEmpty = (plan: Plan, start: string) =>
  weekDays(start).every((day) => SLOTS.every(({ slot }) => !plan[slotKey(day, slot)]?.length));

/** The dishes of the week before `start`, moved seven days on. */
export function previousWeekAs(plan: Plan, start: string, newId: () => string): [string, PlannedDish[]][] {
  return weekDays(start).flatMap((day) =>
    SLOTS.flatMap(({ slot }): [string, PlannedDish[]][] => {
      const dishes = plan[slotKey(addDays(day, -7), slot)];
      return dishes?.length ? [[slotKey(day, slot), dishes.map((d) => ({ ...d, id: newId() }))]] : [];
    }),
  );
}
