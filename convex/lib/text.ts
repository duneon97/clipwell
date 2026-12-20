export function cleanText(value: string, max: number, label: string): string {
  const trimmed = value.replace(/\s+/g, " ").trim();
  if (trimmed.length === 0) {
    throw new Error(`${label} is required.`);
  }
  if (trimmed.length > max) {
    throw new Error(`${label} must be ${max} characters or fewer.`);
  }
  return trimmed;
}

export function cleanMultiline(value: string, max: number, label: string): string {
  const trimmed = value.replace(/\r\n/g, "\n").trim();
  if (trimmed.length === 0) {
    throw new Error(`${label} is required.`);
  }
  if (trimmed.length > max) {
    throw new Error(`${label} must be ${max} characters or fewer.`);
  }
  return trimmed;
}

export function slugify(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return base.length > 0 ? base : "board";
}
