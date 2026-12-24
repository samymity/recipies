import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { useEffect, useRef, useSyncExternalStore } from 'react';

const native = Capacitor.isNativePlatform();

/** The try-out page on claude.ai can neither save files nor be installed. */
export const isPreview = import.meta.env.MODE === 'preview';

/** True when the app was opened from the home screen, so there is nothing left to install. */
export const isInstalled =
  native || matchMedia('(display-mode: standalone)').matches || ('standalone' in navigator && navigator.standalone === true);

// iPads present themselves as Macs, but Macs have no touch screen.
export const isApple = /iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

const backHandlers: (() => void)[] = [];

/** Runs `handler` when the phone's back button is pressed, for as long as the component is on screen. */
export function useBack(handler: () => void) {
  const latest = useRef(handler);
  latest.current = handler;
  useEffect(() => {
    const run = () => latest.current();
    backHandlers.push(run);
    return () => {
      backHandlers.splice(backHandlers.indexOf(run), 1);
    };
  }, []);
}

if (native) {
  void App.addListener('backButton', () => {
    const top = backHandlers.at(-1);
    if (top) top();
    else void App.exitApp();
  });
}

const isCancel = (e: unknown) => e instanceof Error && (e.name === 'AbortError' || /cancel/i.test(e.message));

/** Returns what happened, so the screen can say so. */
export async function shareText(text: string): Promise<'shared' | 'copied' | 'cancelled'> {
  if (native || typeof navigator.share === 'function') {
    try {
      await Share.share({ text });
      return 'shared';
    } catch (e) {
      if (isCancel(e)) return 'cancelled';
      if (native) throw e;
      // Some browsers offer sharing but refuse it inside a frame. Copying still works there.
    }
  }
  await navigator.clipboard.writeText(text);
  return 'copied';
}

export async function shareFile(name: string, content: string): Promise<void> {
  if (!native) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    return;
  }
  const { uri } = await Filesystem.writeFile({ path: name, data: content, directory: Directory.Cache, encoding: Encoding.UTF8 });
  try {
    await Share.share({ files: [uri] });
  } catch (e) {
    if (!isCancel(e)) throw e;
  }
}

/** Shrinks a camera picture so that hundreds of recipes stay small on the phone. */
export async function shrinkPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not read the picture'))), 'image/jpeg', 0.82),
  );
}

/** Keeps the screen on while a recipe is open, where the phone supports it. */
export function useKeepAwake() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let gone = false;
    const request = async () => {
      if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
      try {
        const l = await navigator.wakeLock.request('screen');
        if (gone) void l.release();
        else lock = l;
      } catch {
        // The phone refused, for example on low battery. The recipe still works.
      }
    };
    void request();
    document.addEventListener('visibilitychange', request);
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', request);
      void lock?.release();
    };
  }, []);
}

/** Chrome's offer to install the page as an app. It arrives once, soon after the page opens. */
interface InstallPrompt extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let installPrompt: InstallPrompt | null = null;
const installListeners = new Set<() => void>();
const setInstallPrompt = (prompt: InstallPrompt | null) => {
  installPrompt = prompt;
  installListeners.forEach((l) => l());
};

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  setInstallPrompt(e as InstallPrompt);
});
window.addEventListener('appinstalled', () => setInstallPrompt(null));

/** The function that installs the app, or null while the browser has made no offer. */
export function useInstall(): (() => void) | null {
  const prompt = useSyncExternalStore(
    (l) => {
      installListeners.add(l);
      return () => installListeners.delete(l);
    },
    () => installPrompt,
  );
  if (!prompt) return null;
  return () => {
    // The browser accepts each offer only once.
    setInstallPrompt(null);
    void prompt.prompt();
  };
}

/** Makes the website open offline and asks the browser not to clear the recipes when space runs low. */
export function prepareWebsite() {
  if (native || !import.meta.env.PROD || isPreview) return;
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch((e: unknown) => console.error(e));
  if (isInstalled) void navigator.storage?.persist?.();
}
