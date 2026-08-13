/**
 * Joins class names, dropping falsy values.
 *
 * Deliberately dependency-free: the project does not need full Tailwind class
 * conflict resolution, only conditional composition.
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}
