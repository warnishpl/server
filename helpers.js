// Usuwa niechciane spacje
export function trimString(str) {
  if (!str) return "";
  return str.replace(/\s+/g, " ").trim();
}