import { openDB, type DBSchema } from 'idb';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { previousWeekAs } from './plan';
import type { Plan, PlannedDish, Recipe, ShoppingState } from './types';

interface Schema extends DBSchema {
  recipes: { key: string; value: Recipe };
  photos: { key: string; value: Blob };
  plan: { key: string; value: PlannedDish[] };
  meta: { key: string; value: ShoppingState };
}

interface State {
  recipes: Map<string, Recipe>;
  plan: Plan;
  shopping: ShoppingState;
}

const EMPTY_SHOPPING: ShoppingState = { bought: {}, extras: [], sections: {} };

export const newId = () => crypto.randomUUID();

const dbPromise = openDB<Schema>('recipes', 1, {
  upgrade(db) {
    db.createObjectStore('recipes', { keyPath: 'id' });
    db.createObjectStore('photos');
    db.createObjectStore('plan');
    db.createObjectStore('meta');
  },
});

let state: State = { recipes: new Map(), plan: {}, shopping: EMPTY_SHOPPING };
const listeners = new Set<() => void>();

function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

export function useStore(): State {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

export async function load() {
  const db = await dbPromise;
  const [recipes, planKeys, planValues, shopping] = await Promise.all([
    db.getAll('recipes'),
    db.getAllKeys('plan'),
    db.getAll('plan'),
    db.get('meta', 'shopping'),
  ]);
  set({
    recipes: new Map(recipes.map((r) => [r.id, r])),
    plan: Object.fromEntries(planKeys.map((key, i) => [key, planValues[i]])),
    shopping: { ...EMPTY_SHOPPING, ...shopping },
  });
}

/** `photo` is the new picture, null to remove it, or undefined to leave it as it is. */
export async function saveRecipe(recipe: Recipe, photo?: Blob | null) {
  const saved = photo === undefined ? recipe : { ...recipe, photoId: photo ? newId() : null };
  const db = await dbPromise;
  const tx = db.transaction(['recipes', 'photos'], 'readwrite');
  void tx.objectStore('recipes').put(saved);
  if (photo && saved.photoId) void tx.objectStore('photos').put(photo, saved.photoId);
  if (photo !== undefined && recipe.photoId) void tx.objectStore('photos').delete(recipe.photoId);
  await tx.done;
  set({ recipes: new Map(state.recipes).set(saved.id, saved) });
}

export async function deleteRecipe(recipe: Recipe) {
  const plan = { ...state.plan };
  const db = await dbPromise;
  const tx = db.transaction(['recipes', 'photos', 'plan'], 'readwrite');
  void tx.objectStore('recipes').delete(recipe.id);
  if (recipe.photoId) void tx.objectStore('photos').delete(recipe.photoId);
  for (const [key, dishes] of Object.entries(plan)) {
    if (!dishes.some((d) => d.recipeId === recipe.id)) continue;
    plan[key] = dishes.filter((d) => d.recipeId !== recipe.id);
    void tx.objectStore('plan').put(plan[key], key);
  }
  await tx.done;
  const recipes = new Map(state.recipes);
  recipes.delete(recipe.id);
  set({ recipes, plan });
}

async function writeSlots(entries: [string, PlannedDish[]][]) {
  set({ plan: { ...state.plan, ...Object.fromEntries(entries) } });
  const tx = (await dbPromise).transaction('plan', 'readwrite');
  for (const [key, dishes] of entries) void tx.store.put(dishes, key);
  await tx.done;
}

export const addDish = (key: string, recipe: Recipe) =>
  writeSlots([[key, [...(state.plan[key] ?? []), { id: newId(), recipeId: recipe.id, servings: recipe.servings }]]]);

export const removeDish = (key: string, id: string) =>
  writeSlots([[key, (state.plan[key] ?? []).filter((d) => d.id !== id)]]);

export const setDishServings = (key: string, id: string, servings: number) =>
  writeSlots([[key, (state.plan[key] ?? []).map((d) => (d.id === id ? { ...d, servings } : d))]]);

export const copyPreviousWeek = (start: string) => writeSlots(previousWeekAs(state.plan, start, newId));

export async function updateShopping(change: (s: ShoppingState) => ShoppingState) {
  set({ shopping: change(state.shopping) });
  await (await dbPromise).put('meta', state.shopping, 'shopping');
}

export function usePhoto(photoId: string | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    setUrl(null);
    if (!photoId) return;
    let current: string | null = null;
    let cancelled = false;
    void dbPromise
      .then((db) => db.get('photos', photoId))
      .then((blob) => {
        if (!blob || cancelled) return;
        current = URL.createObjectURL(blob);
        setUrl(current);
      });
    return () => {
      cancelled = true;
      if (current) URL.revokeObjectURL(current);
    };
  }, [photoId]);
  return url;
}

interface Backup {
  app: 'my-recipes';
  version: 1;
  recipes: Recipe[];
  photos: Record<string, string>;
  plan: Plan;
  shopping: ShoppingState;
}

const toDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

export async function createBackup(): Promise<string> {
  const db = await dbPromise;
  const photos: Record<string, string> = {};
  for (const { photoId } of state.recipes.values()) {
    const blob = photoId && (await db.get('photos', photoId));
    if (photoId && blob) photos[photoId] = await toDataUrl(blob);
  }
  const backup: Backup = { app: 'my-recipes', version: 1, recipes: [...state.recipes.values()], photos, plan: state.plan, shopping: state.shopping };
  return JSON.stringify(backup);
}

function dataUrlToBlob(url: string): Blob {
  const [head, body] = url.split(',');
  const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
  return new Blob([bytes], { type: /^data:([^;]+)/.exec(head)?.[1] ?? 'image/jpeg' });
}

/** Adds the backup to what is on the phone. Where both have a recipe or meal, the backup's wins. */
export async function restoreBackup(text: string): Promise<number> {
  const backup = JSON.parse(text) as Backup;
  if (backup.app !== 'my-recipes' || !Array.isArray(backup.recipes)) throw new Error('Not a backup');
  const photos = Object.entries(backup.photos).map(([id, url]) => [id, dataUrlToBlob(url)] as const);
  const shopping: ShoppingState = {
    bought: { ...state.shopping.bought, ...backup.shopping.bought },
    extras: [...backup.shopping.extras, ...state.shopping.extras.filter((e) => !backup.shopping.extras.some((b) => b.id === e.id))],
    sections: { ...state.shopping.sections, ...backup.shopping.sections },
  };
  const tx = (await dbPromise).transaction(['recipes', 'photos', 'plan', 'meta'], 'readwrite');
  for (const recipe of backup.recipes) void tx.objectStore('recipes').put(recipe);
  for (const [id, blob] of photos) void tx.objectStore('photos').put(blob, id);
  for (const [key, dishes] of Object.entries(backup.plan)) void tx.objectStore('plan').put(dishes, key);
  void tx.objectStore('meta').put(shopping, 'shopping');
  await tx.done;
  await load();
  return backup.recipes.length;
}
