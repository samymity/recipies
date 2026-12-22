/** Starts the one-file try-out page. If the browser blocks storage, recipes last until the page is closed. */
const works = await new Promise<boolean>((resolve) => {
  try {
    const request = indexedDB.open('storage-check');
    request.onsuccess = () => {
      request.result.close();
      resolve(true);
    };
    request.onerror = () => resolve(false);
  } catch {
    resolve(false);
  }
});
// @ts-expect-error The package's types are not reachable through its exports.
if (!works) await import('fake-indexeddb/auto');
await import('./main');

export {};
