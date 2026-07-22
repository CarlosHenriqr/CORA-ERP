export function useSecureCookies() {
  return (process.env.APP_URL ?? "http://localhost:3000").startsWith(
    "https://",
  );
}
