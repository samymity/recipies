import { Plus } from 'lucide-react';
import { useState } from 'react';
import type { Page } from '../App';
import { sampleRecipes } from '../samples';
import { saveRecipe, useStore } from '../store';
import { Photo } from '../ui';

export function RecipesScreen({ open }: { open: (p: Page) => void }) {
  const { recipes } = useStore();
  const [search, setSearch] = useState('');
  const q = search.trim().toLowerCase();
  const found = [...recipes.values()]
    .filter((r) => r.name.toLowerCase().includes(q) || r.ingredients.some((i) => i.name.toLowerCase().includes(q)))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <main className="screen">
      <h1>Recipes</h1>
      {recipes.size ? (
        <>
          <input className="field" type="search" placeholder="Search by dish or ingredient" aria-label="Search recipes" value={search} onChange={(e) => setSearch(e.target.value)} />
          <ul className="recipe-list">
            {found.map((r) => (
              <li key={r.id}>
                <button onClick={() => open({ type: 'recipe', id: r.id })}>
                  <Photo photoId={r.photoId} className="recipe-photo" />
                  <strong>{r.name}</strong>
                  <span>
                    {r.ingredients.length} {r.ingredients.length === 1 ? 'ingredient' : 'ingredients'}, {r.steps.length} {r.steps.length === 1 ? 'step' : 'steps'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {!found.length && <p className="hint">No recipe matches “{search.trim()}”.</p>}
        </>
      ) : (
        <div className="empty">
          <p>Write down a dish you make often: its ingredients with amounts, the steps, and a photo of how it turns out.</p>
          <button className="button" onClick={() => open({ type: 'edit', id: null })}>
            Add your first recipe
          </button>
          <button
            className="button quiet"
            onClick={() => {
              for (const r of sampleRecipes()) void saveRecipe(r);
            }}
          >
            Start with 3 sample recipes
          </button>
        </div>
      )}
      {recipes.size > 0 && (
        <button className="fab" onClick={() => open({ type: 'edit', id: null })}>
          <Plus /> Add recipe
        </button>
      )}
    </main>
  );
}
