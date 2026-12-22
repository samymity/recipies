import { ArrowUp, Camera, Images, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { shrinkPhoto, useBack } from '../device';
import { formatNumber, parseQty, UNITS } from '../quantity';
import { deleteRecipe, newId, saveRecipe, usePhoto, useStore } from '../store';
import { Confirm, Stepper, useToast } from '../ui';

interface IngredientRow {
  id: string;
  name: string;
  qty: string;
  unit: string;
}
interface StepRow {
  id: string;
  text: string;
}

const emptyIngredient = (): IngredientRow => ({ id: newId(), name: '', qty: '', unit: 'g' });
const emptyStep = (): StepRow => ({ id: newId(), text: '' });

export function RecipeEditor({ id, onBack, onSaved }: { id: string | null; onBack: () => void; onSaved: (id: string) => void }) {
  const { recipes, plan } = useStore();
  const original = id ? recipes.get(id) : undefined;
  const toast = useToast();

  const [name, setName] = useState(original?.name ?? '');
  const [servings, setServings] = useState(original?.servings ?? 2);
  const [ingredients, setIngredients] = useState<IngredientRow[]>(() =>
    original?.ingredients.length ? original.ingredients.map((i) => ({ ...i, qty: i.qty === null ? '' : formatNumber(i.qty) })) : [emptyIngredient()],
  );
  const [steps, setSteps] = useState<StepRow[]>(() => (original?.steps.length ? original.steps.map((text) => ({ id: newId(), text })) : [emptyStep()]));
  const [photo, setPhoto] = useState<Blob | null | undefined>(undefined);
  const [errors, setErrors] = useState<{ name?: boolean; qty: Set<string>; unnamed: Set<string> }>({ qty: new Set(), unnamed: new Set() });
  const [asking, setAsking] = useState<'discard' | 'delete' | null>(null);
  const [saving, setSaving] = useState(false);
  const [focusId, setFocusId] = useState<string | null>(null);

  const snapshot = JSON.stringify([name, servings, ingredients, steps]);
  const [initial] = useState(snapshot);
  const changed = snapshot !== initial || photo !== undefined;
  const leave = () => (changed ? setAsking('discard') : onBack());
  useBack(leave);

  const savedPhoto = usePhoto(original?.photoId ?? null);
  const newPhoto = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);
  useEffect(() => () => void (newPhoto && URL.revokeObjectURL(newPhoto)), [newPhoto]);
  const shown = photo === undefined ? savedPhoto : newPhoto;

  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const pickPhoto = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      setPhoto(await shrinkPhoto(file));
    } catch (e) {
      console.error(e);
      toast('That picture could not be opened. Try another one.');
    }
  };

  const known = useMemo(() => [...new Set([...recipes.values()].flatMap((r) => r.ingredients.map((i) => i.name)))].sort(), [recipes]);

  const setIngredient = (rowId: string, change: Partial<IngredientRow>) => setIngredients((rows) => rows.map((r) => (r.id === rowId ? { ...r, ...change } : r)));
  const addIngredient = () => {
    const row = emptyIngredient();
    setIngredients((rows) => [...rows, row]);
    setFocusId(row.id);
  };
  const addStep = () => {
    const row = emptyStep();
    setSteps((rows) => [...rows, row]);
    setFocusId(row.id);
  };
  const moveUp = (i: number) => setSteps((rows) => rows.map((r, j) => (j === i - 1 ? rows[i] : j === i ? rows[i - 1] : r)));

  const save = async () => {
    const filled = ingredients.filter((r) => r.name.trim() || r.qty.trim());
    const qty = new Set(filled.filter((r) => r.qty.trim() && parseQty(r.qty) === null).map((r) => r.id));
    const unnamed = new Set(filled.filter((r) => !r.name.trim()).map((r) => r.id));
    if (!name.trim() || qty.size || unnamed.size) {
      setErrors({ name: !name.trim(), qty, unnamed });
      toast(!name.trim() ? 'Give the recipe a name' : unnamed.size ? 'An amount has no ingredient name' : 'Write amounts as numbers, such as 250, 1.5 or 1/2');
      return;
    }
    setSaving(true);
    const recipeId = original?.id ?? newId();
    try {
      await saveRecipe(
        {
          id: recipeId,
          name: name.trim(),
          servings,
          ingredients: filled.map((r) => {
            const before = original?.ingredients.find((i) => i.id === r.id);
            // An untouched amount keeps its exact value, which the text may have rounded.
            const same = before && before.qty !== null && formatNumber(before.qty) === r.qty;
            return { id: r.id, name: r.name.trim(), qty: same ? before.qty : parseQty(r.qty), unit: r.unit };
          }),
          steps: steps.map((s) => s.text.trim()).filter(Boolean),
          photoId: original?.photoId ?? null,
          createdAt: original?.createdAt ?? Date.now(),
        },
        photo,
      );
      toast('Recipe saved');
      onSaved(recipeId);
    } catch (e) {
      console.error(e);
      setSaving(false);
      toast('The recipe could not be saved. Check free space on the phone.');
    }
  };

  const plannedCount = original ? Object.values(plan).flat().filter((d) => d.recipeId === original.id).length : 0;

  return (
    <main className="screen page editor">
      <div className="page-bar">
        <button className="icon-button" aria-label="Close" onClick={leave}>
          <X />
        </button>
        <button className="button save" disabled={saving} onClick={() => void save()}>
          Save recipe
        </button>
      </div>
      <h1>{original ? 'Edit recipe' : 'New recipe'}</h1>

      <label className="labelled">
        Name of the dish
        <input className="field" value={name} aria-invalid={errors.name} autoCapitalize="sentences" onChange={(e) => {
            setName(e.target.value);
            setErrors((x) => ({ ...x, name: false }));
          }} />
      </label>

      <div className="photo-edit">
        {shown && <img className="hero-photo" src={shown} alt="Finished dish" />}
        <div className="row-buttons">
          <button className="button quiet" onClick={() => camera.current?.click()}>
            <Camera size={20} /> Take photo
          </button>
          <button className="button quiet" onClick={() => gallery.current?.click()}>
            <Images size={20} /> Choose photo
          </button>
        </div>
        {shown && (
          <button className="text-button" onClick={() => setPhoto(original?.photoId ? null : undefined)}>
            Remove photo
          </button>
        )}
        <input ref={camera} hidden type="file" accept="image/*" capture="environment" onChange={(e) => void pickPhoto(e.target)} />
        <input ref={gallery} hidden type="file" accept="image/*" onChange={(e) => void pickPhoto(e.target)} />
      </div>

      <div className="title-row">
        <h2>Ingredients</h2>
        <Stepper label="Servings" value={servings} onChange={setServings} />
      </div>
      <p className="hint">Amounts for this many servings. Leave the amount empty for “to taste”.</p>
      <datalist id="known-ingredients">
        {known.map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>
      <ul className="edit-ingredients">
        {ingredients.map((r, i) => (
          <li key={r.id}>
            <input
              className="field"
              placeholder={i === 0 ? 'Tamarind' : 'Ingredient'}
              aria-label={`Ingredient ${i + 1}`}
              aria-invalid={errors.unnamed.has(r.id)}
              list="known-ingredients"
              autoCapitalize="sentences"
              autoFocus={r.id === focusId}
              value={r.name}
              onChange={(e) => setIngredient(r.id, { name: e.target.value })}
            />
            <input
              className="field qty"
              placeholder={i === 0 ? '40' : 'Amount'}
              aria-label={`Amount of ingredient ${i + 1}`}
              aria-invalid={errors.qty.has(r.id)}
              value={r.qty}
              onChange={(e) => setIngredient(r.id, { qty: e.target.value })}
            />
            <select className="field unit" aria-label={`Unit of ingredient ${i + 1}`} value={r.unit} onChange={(e) => setIngredient(r.id, { unit: e.target.value })}>
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {u || 'number'}
                </option>
              ))}
            </select>
            <button className="icon-button" aria-label={`Remove ingredient ${i + 1}`} onClick={() => setIngredients((rows) => rows.filter((x) => x.id !== r.id))}>
              <X size={20} />
            </button>
          </li>
        ))}
      </ul>
      <button className="button quiet" onClick={addIngredient}>
        <Plus size={20} /> Add ingredient
      </button>

      <h2>Steps</h2>
      <ol className="edit-steps">
        {steps.map((s, i) => (
          <li key={s.id}>
            <b>{i + 1}</b>
            <textarea
              className="field"
              rows={2}
              aria-label={`Step ${i + 1}`}
              placeholder={i === 0 ? 'Soak the tamarind in hot water' : 'What happens next?'}
              autoFocus={s.id === focusId}
              value={s.text}
              onChange={(e) => setSteps((rows) => rows.map((x) => (x.id === s.id ? { ...x, text: e.target.value } : x)))}
            />
            <span>
              <button className="icon-button" aria-label={`Remove step ${i + 1}`} onClick={() => setSteps((rows) => rows.filter((x) => x.id !== s.id))}>
                <X size={20} />
              </button>
              {i > 0 && (
                <button className="icon-button" aria-label={`Move step ${i + 1} up`} onClick={() => moveUp(i)}>
                  <ArrowUp size={20} />
                </button>
              )}
            </span>
          </li>
        ))}
      </ol>
      <button className="button quiet" onClick={addStep}>
        <Plus size={20} /> Add step
      </button>

      {original && (
        <button className="text-button danger" onClick={() => setAsking('delete')}>
          <Trash2 size={18} /> Delete recipe
        </button>
      )}

      {asking === 'discard' && <Confirm title="Leave without saving?" text="Your changes to this recipe will be lost." action="Leave" onClose={() => setAsking(null)} onConfirm={onBack} />}
      {asking === 'delete' && original && (
        <Confirm
          title={`Delete ${original.name}?`}
          text={plannedCount ? `It will also be removed from ${plannedCount} planned ${plannedCount === 1 ? 'meal' : 'meals'}.` : 'This cannot be undone.'}
          action="Delete recipe"
          onClose={() => setAsking(null)}
          onConfirm={() => {
            // The recipe's own page, underneath this one, closes too.
            onBack();
            onBack();
            void deleteRecipe(original).then(() => toast('Recipe deleted'));
          }}
        />
      )}
    </main>
  );
}
