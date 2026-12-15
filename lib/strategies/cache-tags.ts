import { updateTag } from "next/cache";

/** The tag a strategy's kept page carries. The site keeps nothing else by tag. */
export const strategyTag = (id: string) => `strategy:${id}`;

/** Has the kept pages of these strategies made anew. For a server action. */
export function refreshStrategyPages(ids: Iterable<string>): void {
  for (const id of new Set(ids)) updateTag(strategyTag(id));
}
