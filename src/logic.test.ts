import { describe, expect, it } from 'vitest';
import { addDays, weekStart } from './dates';
import { previousWeekAs, slotKey } from './plan';
import { formatFamily, formatQty, parseQty } from './quantity';
import { buildShoppingList, formatNeed, guessSection, ingredientKey, isBought } from './shopping';
import type { Plan, Recipe } from './types';

const recipe = (id: string, servings: number, ingredients: [string, number | null, string][]): Recipe => ({
  id,
  name: id,
  servings,
  ingredients: ingredients.map(([name, qty, unit], i) => ({ id: `${id}${i}`, name, qty, unit })),
  steps: [],
  photoId: null,
  createdAt: 0,
});

describe('quantities', () => {
  it('reads the ways people write amounts', () => {
    expect(parseQty('250')).toBe(250);
    expect(parseQty('1/2')).toBe(0.5);
    expect(parseQty('1 1/2')).toBe(1.5);
    expect(parseQty('1½')).toBe(1.5);
    expect(parseQty('.5')).toBe(0.5);
    for (const bad of ['', 'some', '0', '1/0', '1.2.3']) expect(parseQty(bad)).toBeNull();
  });

  it('writes amounts the way people read them', () => {
    expect(formatQty(1500, 'g')).toBe('1.5 kg');
    expect(formatQty(1.5, 'cup')).toBe('1½ cups');
    expect(formatQty(1, 'cup')).toBe('1 cup');
    expect(formatQty(0.5, '')).toBe('½');
    expect(formatQty(0.05, 'tsp')).toBe('0.1 tsp');
    expect(formatQty(null, 'g')).toBe('');
    expect(formatFamily('tsp', 6)).toBe('2 tbsp');
  });
});

describe('shopping list', () => {
  const recipes = new Map(
    [
      recipe('rasam', 2, [['Tamarind', 20, 'g'], ['Tomatoes', 3, ''], ['Salt', null, '']]),
      recipe('sambar', 4, [['tamarind', 0.05, 'kg'], ['Tomato', 2, 'piece'], ['Tamarind', 1, 'tbsp']]),
    ].map((r) => [r.id, r]),
  );
  const plan: Plan = {
    [slotKey('2026-12-22', 'morning')]: [{ id: 'a', recipeId: 'rasam', servings: 4 }],
    [slotKey('2026-12-23', 'evening')]: [{ id: 'b', recipeId: 'sambar', servings: 4 }],
    [slotKey('2026-12-30', 'evening')]: [{ id: 'c', recipeId: 'sambar', servings: 4 }],
    [slotKey('2026-12-23', 'morning')]: [{ id: 'd', recipeId: 'deleted', servings: 4 }],
  };
  const list = buildShoppingList(plan, ['2026-12-22', '2026-12-23'], recipes, { salt: 'Other' });

  it('adds the same ingredient across recipes, scaled to the servings planned', () => {
    expect(list.map((i) => [i.name, formatNeed(i.need)])).toEqual([
      ['Salt', ''],
      ['Tamarind', '90 g + 1 tbsp'],
      ['Tomatoes', '8'],
    ]);
    expect(list[1].recipes).toEqual(['rasam', 'sambar']);
  });

  it('uses the chosen section over the guessed one', () => {
    expect(list[0].section).toBe('Other');
    expect(list[2].section).toBe('Vegetables and fruit');
  });

  it('unticks an item only when more is needed than was bought', () => {
    const tamarind = list[1];
    expect(isBought(tamarind, undefined)).toBe(false);
    expect(isBought(tamarind, { g: 90, tsp: 3 })).toBe(true);
    expect(isBought(tamarind, { g: 200, tsp: 3 })).toBe(true);
    expect(isBought(tamarind, { g: 60, tsp: 3 })).toBe(false);
    expect(isBought(list[0], {})).toBe(true);
  });

  it('matches singular and plural names', () => {
    for (const [a, b] of [['Tomatoes', 'tomato'], ['Onions', ' onion '], ['Green chillies', 'green chilli'], ['Curry leaves', 'curry leaf'], ['Green chilly', 'green chilli'], ['Cloves', 'clove'], ['Potatoes', 'potato'], ['Berries', 'berry']]) {
      expect(ingredientKey(a)).toBe(ingredientKey(b));
    }
  });

  it('guesses where to look in the shop', () => {
    const cases: Record<string, string> = {
      'Red chilli powder': 'Spices and masala',
      'Dried red chillies': 'Spices and masala',
      'Coriander seeds': 'Spices and masala',
      Tamarind: 'Spices and masala',
      'Green chillies': 'Vegetables and fruit',
      'Curry leaves': 'Vegetables and fruit',
      Coriander: 'Vegetables and fruit',
      Pyaz: 'Vegetables and fruit',
      Eggplant: 'Vegetables and fruit',
      Eggs: 'Dairy and eggs',
      Paneer: 'Dairy and eggs',
      'Toor dal': 'Rice, flour and dal',
      'Foil': 'Other',
    };
    for (const [name, section] of Object.entries(cases)) expect([name, guessSection(name)]).toEqual([name, section]);
  });
});

describe('weeks', () => {
  it('starts on Monday, across month and year ends', () => {
    expect(weekStart('2026-12-22')).toBe('2026-12-21');
    expect(weekStart('2026-12-27')).toBe('2026-12-21');
    expect(weekStart('2027-01-01')).toBe('2026-12-28');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('copies the previous week onto the same weekdays', () => {
    const plan: Plan = { [slotKey('2026-12-22', 'morning')]: [{ id: 'a', recipeId: 'r', servings: 3 }] };
    expect(previousWeekAs(plan, '2026-12-28', () => 'new')).toEqual([['2026-12-29|morning', [{ id: 'new', recipeId: 'r', servings: 3 }]]]);
  });
});
