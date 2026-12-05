import { useCallback, useEffect, useState } from "react";

const TOUR_COMPLETED_KEY = "socialmax-tour-completed";
const CHECKLIST_DISMISSED_KEY = "socialmax-checklist-dismissed";
const TOUR_EVENT = "socialmax-tour-sync";

export interface TourStateSnapshot {
  isOpen: boolean;
  stepIndex: number;
  completed: boolean;
  checklistDismissed: boolean;
}

function readStoredFlag(key: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(key) === "true";
  } catch {
    return false;
  }
}

function writeStoredFlag(key: string, value: boolean) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value ? "true" : "false");
  } catch {
    // ignore storage errors
  }
}

let sharedState: TourStateSnapshot = {
  isOpen: false,
  stepIndex: 0,
  completed: readStoredFlag(TOUR_COMPLETED_KEY),
  checklistDismissed: readStoredFlag(CHECKLIST_DISMISSED_KEY),
};

function broadcastState(next: TourStateSnapshot) {
  sharedState = next;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<TourStateSnapshot>(TOUR_EVENT, { detail: next }));
  }
}

export function useProductTour() {
  const [state, setState] = useState<TourStateSnapshot>(sharedState);

  useEffect(() => {
    const onSync = (e: Event) => {
      const detail = (e as CustomEvent<TourStateSnapshot>).detail;
      if (detail) setState(detail);
    };
    window.addEventListener(TOUR_EVENT, onSync);
    return () => window.removeEventListener(TOUR_EVENT, onSync);
  }, []);

  const startTour = useCallback(() => {
    broadcastState({ ...sharedState, isOpen: true, stepIndex: 0 });
  }, []);

  const closeTour = useCallback((markDone = true) => {
    const completed = markDone ? true : sharedState.completed;
    if (markDone) writeStoredFlag(TOUR_COMPLETED_KEY, true);
    broadcastState({ ...sharedState, isOpen: false, completed });
  }, []);

  const setStepIndex = useCallback((stepIndex: number) => {
    broadcastState({ ...sharedState, stepIndex });
  }, []);

  const dismissChecklist = useCallback((dismissed: boolean) => {
    writeStoredFlag(CHECKLIST_DISMISSED_KEY, dismissed);
    broadcastState({ ...sharedState, checklistDismissed: dismissed });
  }, []);

  return {
    ...state,
    startTour,
    closeTour,
    setStepIndex,
    dismissChecklist,
  };
}
