const FILE_LINK = /\[([^\]]+)\]\(file:\/\/[^)\s]+\)/gu;
const FILE_URL = /file:\/\/\/?\S+/gu;
const CLIMBING_PATH = /(?:\.\.\/)+\S+/gu;

function baseName(path: string): string {
  const trimmed = path.replace(/[)\].,;:]+$/u, '');
  return trimmed.slice(trimmed.lastIndexOf('/') + 1);
}

export function readableAgyText(text: string): string {
  return text
    .replace(FILE_LINK, (_match, label: string) => label)
    .replace(FILE_URL, baseName)
    .replace(CLIMBING_PATH, baseName);
}
