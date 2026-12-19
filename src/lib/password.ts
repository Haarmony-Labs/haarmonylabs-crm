/** Why a new password is refused, or null when it is fine. Our phone numbers are printed on the website, so a bare number is not allowed. */
export function passwordProblem(next: string, again: string): string | null {
  if (next !== again) return "The two new passwords are not the same.";
  if (next.length < 10) return "Use 10 or more characters. Three or four random words are easy to remember.";
  if (next.length > 72) return "Use 72 characters or fewer.";
  if (/^[+\d\s-]+$/.test(next)) return "Use some words too. Numbers alone, like a phone number, are easy to guess.";
  return null;
}
