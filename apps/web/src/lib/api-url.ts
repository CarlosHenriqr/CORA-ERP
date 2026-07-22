export function getApiUrl() {
  const configured = (process.env.API_URL ?? "http://localhost:3333").replace(
    /\/$/,
    "",
  );
  return configured.endsWith("/api") ? configured : `${configured}/api`;
}
