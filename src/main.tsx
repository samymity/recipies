import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/devanagari-600.css';
import '@fontsource/baloo-2/devanagari-700.css';
import '@fontsource/mukta/latin-400.css';
import '@fontsource/mukta/latin-600.css';
import '@fontsource/mukta/devanagari-400.css';
import '@fontsource/mukta/devanagari-600.css';
import './styles.css';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { prepareWebsite } from './device';
import { load } from './store';

const root = createRoot(document.getElementById('root')!);

prepareWebsite();
load().then(
  () => root.render(<App />),
  (e: unknown) => {
    console.error(e);
    root.render(
      <main className="screen">
        <h1>Your recipes could not be opened</h1>
        <p>Close the app fully and open it again. If the phone is out of storage, free some space first.</p>
      </main>,
    );
  },
);
