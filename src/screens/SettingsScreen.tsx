import { Download } from 'lucide-react';
import { useRef } from 'react';
import { today } from '../dates';
import { isApple, isInstalled, shareFile, useInstall } from '../device';
import { createBackup, restoreBackup, useStore } from '../store';
import { useToast } from '../ui';

function InstallSection() {
  const install = useInstall();
  return (
    <section className="settings">
      <h2>Install the app</h2>
      {isInstalled ? (
        <p>My Recipes is installed. You opened it from your home screen.</p>
      ) : install ? (
        <>
          <p>Put My Recipes on your home screen. It opens like any other app and works without internet.</p>
          <button className="button" onClick={install}>
            <Download size={20} /> Install app
          </button>
        </>
      ) : isApple ? (
        <ol>
          <li>Open this page in Safari.</li>
          <li>Tap the Share button.</li>
          <li>Choose Add to Home Screen.</li>
        </ol>
      ) : (
        <>
          <ol>
            <li>Open this page in Chrome.</li>
            <li>Tap the menu with three dots.</li>
            <li>Choose Install app or Add to Home screen.</li>
          </ol>
          <p className="hint">If the menu offers Open My Recipes instead, it is installed already.</p>
        </>
      )}
    </section>
  );
}

export function SettingsScreen() {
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
  };
  const restore = async (f: File) => {
    try {
      const count = await restoreBackup(await f.text());
      toast(`Restored ${count} ${count === 1 ? 'recipe' : 'recipes'}`);
    } catch (e) {
      console.error(e);
      toast('That file is not a My Recipes backup. Nothing was changed.');
    }
  };

  return (
    <main className="screen">
      <h1>Settings</h1>
      <InstallSection />
      <section className="settings">
        <h2>Backup</h2>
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
      </section>
    </main>
  );
}
