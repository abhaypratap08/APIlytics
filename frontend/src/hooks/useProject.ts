import { useEffect, useState } from "react";
import { api } from "../api/client";

export function useProject() {
  const [projectId, setProjectId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("project_id");
    if (fromUrl) {
      setProjectId(fromUrl);
      return;
    }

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
  }, []);

  return { projectId, error };
}
