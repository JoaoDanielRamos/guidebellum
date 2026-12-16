/**
 * Whether this is a test copy of the site and not the real one. The host
 * builds every branch but the main one as a preview: the staging site, and a
 * copy for each pull request. What is made on one is for trying things out,
 * so it says what it is and stays out of search engines.
 */
export function isTestCopy(environment: string | undefined): boolean {
  return environment === "preview";
}
