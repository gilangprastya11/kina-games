// Family voice recordings, stored only on this device (IndexedDB).
const open = () =>
  new Promise((resolve, reject) => {
    const r = indexedDB.open('kina-voices', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('clips');
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

async function run(mode, action) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('clips', mode);
    const request = action(tx.objectStore('clips'));
    tx.oncomplete = () => {
      db.close();
      resolve(request.result);
    };
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadRecordings() {
  try {
    const keys = await run('readonly', (s) => s.getAllKeys());
    const blobs = await run('readonly', (s) => s.getAll());
    return keys.map((k, i) => [k, blobs[i]]);
  } catch {
    return [];
  }
}

export const saveRecording = (key, blob) => run('readwrite', (s) => s.put(blob, key));
export const deleteRecording = (key) => run('readwrite', (s) => s.delete(key));
