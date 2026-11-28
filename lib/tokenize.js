export function tokenize(text) {
  if (!text) return [];

  return text.toLowerCase().match(/[\p{L}\p{N}]+[#+]*/gu) ?? [];
}