/**
 * Removes any sent photo artifacts from browser memory, Web Storage (localStorage/sessionStorage),
 * IndexedDB, and Cache Storage immediately after delivery.
 */
export async function purgePhotoFromBrowserStorage(
  itemId: string,
  previewUrl?: string,
): Promise<void> {
  if (previewUrl && previewUrl.startsWith('blob:')) {
    try {
      URL.revokeObjectURL(previewUrl);
    } catch {
      // Ignore revoke errors
    }
  }

  try {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(itemId);
      window.localStorage.removeItem(`photo_${itemId}`);
      window.sessionStorage.removeItem(itemId);
      window.sessionStorage.removeItem(`photo_${itemId}`);
    }
  } catch {
    // Ignore restricted storage access
  }

  try {
    if (typeof indexedDB !== 'undefined' && typeof indexedDB.databases === 'function') {
      const dbs = await indexedDB.databases();
      for (const dbInfo of dbs) {
        if (dbInfo.name && /shutter|photo|capture|queue/i.test(dbInfo.name)) {
          indexedDB.deleteDatabase(dbInfo.name);
        }
      }
    }
  } catch {
    // Ignore IndexedDB unavailability
  }

  try {
    if (typeof caches !== 'undefined') {
      const cacheKeys = await caches.keys();
      for (const key of cacheKeys) {
        if (/shutter|photo|capture/i.test(key)) {
          await caches.delete(key);
        }
      }
    }
  } catch {
    // Ignore Cache Storage unavailability
  }
}
