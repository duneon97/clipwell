const STORAGE_KEY = "clipwell.author";

export function readAuthor(): string {
  try {
    return localStorage.getItem(STORAGE_KEY)?.trim() ?? "";
  } catch {
    return "";
  }
}

export function writeAuthor(name: string): string {
  const cleaned = name.replace(/\s+/g, " ").trim().slice(0, 40);
  try {
    if (cleaned) localStorage.setItem(STORAGE_KEY, cleaned);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Private browsing can block storage. The name still works for this visit.
  }
  return cleaned;
}
