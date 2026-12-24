import { useState } from 'react';
import { isInstalled, isPreview, useInstall } from './device';

const KEY = 'install-banner-closed';

/** Offers to install the app when the website is opened in a browser. */
export function InstallBanner({ showHow }: { showHow: () => void }) {
  const install = useInstall();
  const [closed, setClosed] = useState(() => isInstalled || isPreview || localStorage.getItem(KEY) !== null);
  if (closed) return null;

  const close = () => {
    localStorage.setItem(KEY, 'yes');
    setClosed(true);
  };

  return (
    <aside className="install-banner" aria-label="Install My Recipes">
      <img src="./icon-192.png" alt="" />
      <div>
        <h2>Install My Recipes</h2>
        <p>It opens from your home screen and works without internet.</p>
      </div>
      <div className="row-buttons">
        <button className="button quiet" onClick={close}>
          Not now
        </button>
        <button
          className="button"
          onClick={() => {
            close();
            if (install) install();
            else showHow();
          }}
        >
          Install app
        </button>
      </div>
    </aside>
  );
}
