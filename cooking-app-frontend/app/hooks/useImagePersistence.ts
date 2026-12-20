
"use client";

import { useCallback, useEffect, useState } from "react";

export function useImagePersistence(storageKey: string) {
  const [image, setImage] = useState<File | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let active = true;

    async function restoreImage() {
      try {
        const request = indexedDB.open("form-drafts", 1);

        const db = await new Promise<IDBDatabase>(
          (resolve, reject) => {
            request.onupgradeneeded = () => {
              request.result.createObjectStore("images");
            };

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          },
        );

        const transaction = db.transaction("images", "readonly");
        const requestImage = transaction
          .objectStore("images")
          .get(storageKey);

        const savedImage = await new Promise<File | null>(
          (resolve, reject) => {
            requestImage.onsuccess = () =>
              resolve(requestImage.result ?? null);

            requestImage.onerror = () =>
              reject(requestImage.error);
          },
        );

        if (active) {
          setImage(savedImage);
        }

        db.close();
      } catch (error) {
        console.error("Failed to restore image:", error);
      } finally {
        if (active) setIsLoaded(true);
      }
    }

    restoreImage();

    return () => {
      active = false;
    };
  }, [storageKey]);

  const saveImage = useCallback(
    async (file: File | null) => {
      setImage(file);

      try {
        const request = indexedDB.open("form-drafts", 1);

        const db = await new Promise<IDBDatabase>(
          (resolve, reject) => {
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          },
        );

        const transaction = db.transaction(
          "images",
          "readwrite",
        );

        const store = transaction.objectStore("images");

        if (file) {
          store.put(file, storageKey);
        } else {
          store.delete(storageKey);
        }

        await new Promise<void>((resolve, reject) => {
          transaction.oncomplete = () => resolve();
          transaction.onerror = () =>
            reject(transaction.error);
          transaction.onabort = () =>
            reject(transaction.error);
        });

        db.close();
      } catch (error) {
        console.error("Failed to persist image:", error);
      }
    },
    [storageKey],
  );

  const clearImage = useCallback(async () => {
    await saveImage(null);
  }, [saveImage]);

  return {
    image,
    saveImage,
    clearImage,
    isLoaded,
  };
}
