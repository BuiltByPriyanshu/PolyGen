import { useEffect, useState } from "react";
import { checkBackend } from "./api.js";

// Returns "checking" | "online" | "offline" | "mock".
export function useBackendStatus(intervalMs = 15000) {
  const [state, setState] = useState("checking");

  useEffect(() => {
    let alive = true;
    async function run() {
      const result = await checkBackend();
      if (alive) setState(result.mock ? "mock" : result.ok ? "online" : "offline");
    }
    run();
    const id = setInterval(run, intervalMs);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [intervalMs]);

  return state;
}
