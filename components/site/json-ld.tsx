/**
 * Structured data: facts about the page in a form search engines read. The
 * browser shows none of it.
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // A "<" in the data could close the script early, so it is written as its code.
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
