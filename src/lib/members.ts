/** MEMBERS looks like "a@x.com:Mrunal,b@y.com:Haarshil". Anyone not listed is refused, even with a valid login. */
export function memberName(email: string | undefined | null, members: string | undefined): string | null {
  if (!email) return null;
  for (const entry of (members ?? "").split(",")) {
    const i = entry.lastIndexOf(":");
    if (i > 0 && entry.slice(0, i).trim().toLowerCase() === email.toLowerCase()) return entry.slice(i + 1).trim() || null;
  }
  return null;
}
