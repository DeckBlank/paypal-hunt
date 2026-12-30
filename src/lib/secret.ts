/** Secret aleatorio fácil de dictar: 4 grupos de 4 caracteres (sin 0/O, 1/l/i). */
export function generateSecret() {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
  return chars.match(/.{4}/g)!.join('-');
}
