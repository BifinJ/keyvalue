import bcrypt from "bcryptjs";

/**
 * Hashes a plain text password
 */
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 10;
  const hashed = await bcrypt.hash(password, saltRounds);
  return hashed;
}

/**
 * Verifies a plain text password against a hash
 */
export async function verifyPassword(
  password: string,
  hashedPassword: string
): Promise<boolean> {
  return await bcrypt.compare(password, hashedPassword);
}
