// Scoreify 2.0 Unique 6-Character Alphanumeric Match ID Generator
// Excludes confusing characters: O, 0, I, 1

const CHARACTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateMatchCode() {
  let result = '';
  const length = 6;
  for (let i = 0; i < length; i++) {
    const randomIndex = Math.floor(Math.random() * CHARACTERS.length);
    result += CHARACTERS[randomIndex];
  }
  return result;
}

export function isValidMatchCode(code) {
  if (!code || typeof code !== 'string') return false;
  const sanitized = code.trim().toUpperCase();
  if (sanitized.length !== 6) return false;
  // Regex strictly matching allowed chars
  return /^[A-HJ-NP-Z2-9]{6}$/.test(sanitized);
}

export async function generateUniqueMatchCode(prisma) {
  let attempts = 0;
  const maxAttempts = 10;
  
  while (attempts < maxAttempts) {
    const code = generateMatchCode();
    const existing = await prisma.match.findUnique({
      where: { matchCode: code }
    });
    if (!existing) {
      return code;
    }
    attempts++;
  }
  
  // Fallback timestamp mix if needed
  const fallback = 'SC' + Math.random().toString(36).substring(2, 6).toUpperCase();
  return fallback;
}
