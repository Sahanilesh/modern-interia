import bcrypt from 'bcrypt';

const SALT_ROUNDS = 12;

export function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

export function verifyPassword(plainPassword, passwordHash) {
  return bcrypt.compare(plainPassword, passwordHash);
}

// A real bcrypt hash of a random value, computed once. Comparing against it
// when an email is unknown keeps login response times similar for existing
// and non-existing accounts (prevents user enumeration via timing).
let dummyHashPromise;
export function getDummyHash() {
  dummyHashPromise ??= bcrypt.hash(`dummy-${Math.random()}`, SALT_ROUNDS);
  return dummyHashPromise;
}
