import { formatFamily, toFamily } from './quantity';
import { slotKey } from './plan';
import type { Bought, Plan, Recipe } from './types';

export const SECTIONS = ['Vegetables and fruit', 'Dairy and eggs', 'Meat and fish', 'Rice, flour and dal', 'Spices and masala', 'Other'];

export interface ShoppingItem {
  key: string;
  name: string;
  /** Total needed, by unit family. Empty when no recipe gives an amount. */
  need: Bought;
  recipes: string[];
  section: string;
}

/** Makes "Tomatoes" and "tomato" the same ingredient. */
export function ingredientKey(name: string): string {
  let k = name.trim().toLowerCase().replace(/\s+/g, ' ');
  if (k.endsWith('leaves')) return k.slice(0, -6) + 'leaf';
  if (k.endsWith('oes')) k = k.slice(0, -2);
  else if (k.endsWith('s') && !k.endsWith('ss')) k = k.slice(0, -1);
  return k.replace(/(ie|y)$/, 'i');
}

// The first match wins, so "chilli powder" is a spice and "green chilli" is a vegetable.
const RULES: [RegExp, string][] = [
  [/\b(bell pepper|capsicum|shimla mirch|green chill|hari mirch|curry lea|coriander lea|green coriander|coconut)/, SECTIONS[0]],
  [/\b(powder|seeds?|masala|whole spice|peppercorns?|black pepper|haldi|turmeric|jeera|cumin|mustard|rai|sarson|hing|asafo?etida|tamarind|imli|salt|namak|sugar|jaggery|gur|cardamom|elaichi|cinnamon|dalchini|cloves|laung|bay lea|tej patta|star anise|saffron|kesar|kasuri|red chill|dried chill|dry chill|vinegar|oil|soy sauce)\b/, SECTIONS[4]],
  [/\b(red chill|dried chill|dry chill|bay lea)/, SECTIONS[4]],
  [/\b(milk|doodh|curd|yogh?urt|dahi|paneer|cheese|butter|ghee|cream|malai|khoya|eggs?|anda)\b/, SECTIONS[1]],
  [/\b(chicken|mutton|lamb|fish|prawns?|shrimp|keema|meat|beef|pork)\b/, SECTIONS[2]],
  [/\b(rice|chawal|poha|flour|atta|maida|besan|suji|sooji|rava|semolina|dal|daal|lentils?|chana|chickpeas?|chole|rajma|moong|toor|urad|masoor|bread|pasta|noodles?|vermicelli|oats|dosa batter|idli batter|peanuts?|cashews?|almonds?)\b/, SECTIONS[3]],
  [/\b(onions?|pyaa?z|tomato(es)?|tamatar|potato(es)?|aloo|garlic|lahsun|ginger|adrak|chill(i|y|ies)|mirch|coriander|dhaniya|cilantro|mint|pudina|spinach|palak|methi|carrots?|gajar|peas|matar|beans?|cabbage|patta gobhi|cauliflower|gobi|gobhi|brinjals?|baingan|eggplants?|aubergines?|okra|bhindi|lady ?fingers?|cucumbers?|kheera|radish|mooli|beetroot|pumpkin|kaddu|lauki|gourd|karela|tori|drumsticks?|mushrooms?|broccoli|lettuce|corn|lemons?|limes?|nimbu|apples?|bananas?|mangos?|mangoes|vegetables?|spring onions?|leaf|leaves|sweet potato(es)?)\b/, SECTIONS[0]],
];

export function guessSection(name: string): string {
  const n = name.toLowerCase();
  return RULES.find(([pattern]) => pattern.test(n))?.[1] ?? 'Other';
}

export function buildShoppingList(plan: Plan, days: string[], recipes: Map<string, Recipe>, sections: Record<string, string>): ShoppingItem[] {
  const items = new Map<string, ShoppingItem>();
  for (const day of days) {
    for (const slot of ['morning', 'evening'] as const) {
      for (const dish of plan[slotKey(day, slot)] ?? []) {
        const recipe = recipes.get(dish.recipeId);
        if (!recipe) continue;
        for (const ingredient of recipe.ingredients) {
          const key = ingredientKey(ingredient.name);
          let item = items.get(key);
          if (!item) {
            item = { key, name: ingredient.name.trim(), need: {}, recipes: [], section: sections[key] ?? guessSection(ingredient.name) };
            items.set(key, item);
          }
          if (!item.recipes.includes(recipe.name)) item.recipes.push(recipe.name);
          if (ingredient.qty !== null) {
            const [family, amount] = toFamily((ingredient.qty * dish.servings) / recipe.servings, ingredient.unit);
            item.need[family] = (item.need[family] ?? 0) + amount;
          }
        }
      }
    }
  }
  return [...items.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** An item stays ticked until the plan needs more of it than was bought. */
export function isBought(item: ShoppingItem, bought: Bought | undefined): boolean {
  return !!bought && Object.entries(item.need).every(([family, amount]) => amount <= (bought[family] ?? 0) + 1e-6);
}

export const formatNeed = (need: Bought) =>
  Object.entries(need)
    .map(([family, amount]) => formatFamily(family, amount))
    .join(' + ');

export function shoppingText(title: string, groups: [string, { name: string; amount: string }[]][]): string {
  const blocks = groups.map(([section, items]) =>
    [section, ...items.map((i) => (i.amount ? `- ${i.name}: ${i.amount}` : `- ${i.name}`))].join('\n'),
  );
  return [title, ...blocks].join('\n\n');
}
