/** Buat hash kata sandi admin: npm run ads:hash-password -- "<sandi>" */
import { hashPassword } from './security.ts';

const pw = process.argv[2];
if (!pw || pw.length < 12) {
  console.error('Kata sandi minimal 12 karakter.');
  process.exit(1);
}
console.log(hashPassword(pw));
