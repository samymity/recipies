import { Plus } from 'lucide-react';
import { useRef, useState } from 'react';
import type { Page } from '../App';
import { today } from '../dates';
import { canSaveFiles, shareFile } from '../device';
import { sampleRecipes } from '../samples';
import { createBackup, restoreBackup, saveRecipe, useStore } from '../store';
import { Photo, Sheet, useToast } from '../ui';

function BackupSheet({ onClose }: { onClose: () => void }) {
  const file = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const { recipes } = useStore();

  const save = async () => {
    try {
      await shareFile(`my-recipes-${today()}.json`, await createBackup());
    } catch (e) {
      console.error(e);
      toast('The backup could not be saved. Check free space on the phone.');
    }
    onClose();
  };
  const restore = async (f: File) => {
    try {
      const count = await restoreBackup(await f.text());
      toast(`Restored ${count} ${count === 1 ? 'recipe' : 'recipes'}`);
    } catch (e) {
      console.error(e);
      toast('That file is not a My Recipes backup. Nothing was changed.');
    }
    onClose();
  };

  return (
    <Sheet title="Backup" onClose={onClose}>
      <p>Your recipes are kept only on this phone. Save a backup to Google Drive or send it to yourself, so you can bring everything back on a new phone.</p>
      <button className="button" disabled={!recipes.size} onClick={() => void save()}>
        Save a backup
      </button>
      <button className="button quiet" onClick={() => file.current?.click()}>
        Restore from a backup
      </button>
      <input
        ref={file}
        hidden
        type="file"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void restore(f);
        }}
      />
    </Sheet>
  );
}

export function RecipesScreen({ open }: { open: (p: Page) => void }) {
  const { recipes } = useStore();
  const [search, setSearch] = useState('');
  const [backup, setBackup] = useState(false);
  const q = search.trim().toLowerCase();
  const found = [...recipes.values()]
    .filter((r) => r.name.toLowerCase().includes(q) || r.ingredients.some((i) => i.name.toLowerCase().includes(q)))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <main className="screen">
      <div className="title-row">
        <h1>Recipes</h1>
        {canSaveFiles && (
          <button className="text-button" onClick={() => setBackup(true)}>
            Backup
          </button>
        )}
      </div>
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
      {backup && <BackupSheet onClose={() => setBackup(false)} />}
    </main>
  );
}
