
const rawApiBase = (
  import.meta.env.VITE_API_BASE_URL || ""
).trim().replace(/\/+$/, "");

export async function apiUrl(path: string): Promise<string> {
  const normalizedPath = path.startsWith("/")
    ? path
    : `/${path}`;

  return rawApiBase
    ? `${rawApiBase}${normalizedPath}`
    : normalizedPath;
}
