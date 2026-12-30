import { useEffect } from "react";

// Refresh, tab close and the redirect on an expired session leave without the router: ask the browser to confirm.
// The logout button also dispatches this event to detect unsaved work.
export function useBeforeUnloadWarning(isDirty) {
  useEffect(() => {
    if (!isDirty) return undefined;
    const confirmLeave = (event) => event.preventDefault();
    window.addEventListener("beforeunload", confirmLeave);
    return () => window.removeEventListener("beforeunload", confirmLeave);
  }, [isDirty]);
}
