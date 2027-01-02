import { useEffect, useState } from "react";

import type { SearchBy } from "./feed";

/** The typed words and the debounced query shared by every full section list. */
export function useSectionSearch() {
  const [text, setText] = useState("");
  const [by, setBy] = useState<SearchBy>("any");
  const [q, setQ] = useState("");
  useEffect(() => {
    const next = text.trim();
    if (!next) {
      setQ("");
      return;
    }
    const timer = setTimeout(() => setQ(next), 350);
    return () => clearTimeout(timer);
  }, [text]);
  return {
    text,
    onText: (value: string) => setText(value.slice(0, 80)),
    by,
    onBy: setBy,
    q,
  };
}
