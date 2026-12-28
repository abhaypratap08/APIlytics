import { useEffect, useState } from "react";
import { api } from "../api/client";

export function useProject() {
  const [projectId, setProjectId] = useState<string | null>(
    () => new URLSearchParams(window.location.search).get("project_id"),
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (projectId) return;

    let cancelled = false;
    api
      .devContext()
      .then((context) => {
        if (!cancelled) setProjectId(context.project_id);
      })
      .catch((cause: Error) => {
        if (!cancelled) setError(cause.message);
      });

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  return { projectId, error };
}
