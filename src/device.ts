import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { useEffect, useRef } from 'react';

const native = Capacitor.isNativePlatform();

/** The try-out page on claude.ai cannot save files. */
export const canSaveFiles = import.meta.env.MODE !== 'preview';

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
