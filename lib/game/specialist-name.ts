/** A specialist by its first name, where every name in a row ends the same. */
export function shortSpecialistName(name: string): string {
  return name.replace(/ Specialist$/, "");
}
