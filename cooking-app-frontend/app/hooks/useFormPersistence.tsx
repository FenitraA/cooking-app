
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function useFormPersistence<T>(
  storageKey: string,
  initialValue: T,
) {
  const [value, setValue] = useState<T>(initialValue);
  const [isLoaded, setIsLoaded] = useState(false);
  const [saveVersion, setSaveVersion] = useState(0);

  const skipNextSave = useRef(false);

  useEffect(() => {
    try {
      const savedValue = localStorage.getItem(storageKey);

      if (savedValue !== null) {
        setValue(JSON.parse(savedValue) as T);
      }
    } catch (error) {
      console.error("Failed to restore form draft:", error);
    } finally {
      setIsLoaded(true);
    }
  }, [storageKey]);

  useEffect(() => {
    if (!isLoaded) return;

    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }

    try {
      localStorage.setItem(storageKey, JSON.stringify(value));
    } catch (error) {
      console.error("Failed to save form draft:", error);
    }
  }, [value, storageKey, isLoaded, saveVersion]);

  const clearDraft = useCallback(() => {
    try {
      localStorage.removeItem(storageKey);
    } catch (error) {
      console.error("Failed to clear form draft:", error);
    }

    skipNextSave.current = true;
    setValue(initialValue);
    setSaveVersion((v) => v + 1);
  }, [storageKey, initialValue]);

  return {
    value,
    setValue,
    clearDraft,
    isLoaded,
  };
}
