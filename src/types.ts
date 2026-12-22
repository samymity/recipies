export type Slot = 'morning' | 'evening';

export interface Ingredient {
  id: string;
  name: string;
  /** null means no fixed amount, such as salt to taste. */
  qty: number | null;
  unit: string;
}

export interface Recipe {
  id: string;
  name: string;
  servings: number;
  ingredients: Ingredient[];
  steps: string[];
  photoId: string | null;
  createdAt: number;
}

export interface PlannedDish {
  id: string;
  recipeId: string;
  servings: number;
}

/** Keyed by slotKey(date, slot). */
export type Plan = Record<string, PlannedDish[]>;

export interface ExtraItem {
  id: string;
  name: string;
  done: boolean;
}

/** Amounts already bought for one ingredient, by unit family. */
export type Bought = Record<string, number>;

export interface ShoppingState {
  /** Keyed by week start, then ingredient key. */
  bought: Record<string, Record<string, Bought>>;
  extras: ExtraItem[];
  /** The person's own choice of section, keyed by ingredient key. */
  sections: Record<string, string>;
}
