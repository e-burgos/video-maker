const PROJECT_SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/u;

export const RESERVED_MEDIA_DIRECTORIES = ['social', 'social-images'] as const;

export function isReservedMediaDirectory(value: string): boolean {
  return (RESERVED_MEDIA_DIRECTORIES as readonly string[]).includes(value);
}

export function isValidProjectSlug(value: string): boolean {
  return PROJECT_SLUG_PATTERN.test(value) && !isReservedMediaDirectory(value);
}
