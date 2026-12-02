import { useEffect } from "react";

/** Names the browser tab after the screen, so tabs and history entries can be told apart. */
export function useDocumentTitle(title: string): void {
  useEffect(() => {
    document.title = `${title} · Iceblink Studio`;
  }, [title]);
}
