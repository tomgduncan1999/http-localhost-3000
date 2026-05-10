import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { readJsonFile, writeJsonFile } from "./serverStorage";

export type UserAccount = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "staff";
  passwordHash: string;
  salt: string;
  createdAt: string;
};

export type PublicUserAccount = Omit<UserAccount, "passwordHash" | "salt">;

const usersFile = "users.json";

function normaliseEmail(email: string) {
  return email.trim().toLowerCase();
}

function hashPassword(password: string, salt: string) {
  return scryptSync(password, salt, 64).toString("hex");
}

function toPublicUser(user: UserAccount): PublicUserAccount {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export async function listUsers() {
  return (await readJsonFile<UserAccount[]>(usersFile, [])).map(toPublicUser);
}

export async function createUserAccount(input: {
  name: string;
  email: string;
  password: string;
}) {
  const name = input.name.trim();
  const email = normaliseEmail(input.email);
  if (!name || !email || input.password.length < 8) {
    throw new Error("Name, email, and an 8 character password are required.");
  }

  const users = await readJsonFile<UserAccount[]>(usersFile, []);
  if (users.some((user) => user.email === email)) {
    throw new Error("A user with this email already exists.");
  }

  const salt = randomBytes(16).toString("hex");
  const user: UserAccount = {
    id: randomBytes(16).toString("hex"),
    name,
    email,
    role: users.length ? "staff" : "admin",
    passwordHash: hashPassword(input.password, salt),
    salt,
    createdAt: new Date().toISOString(),
  };

  await writeJsonFile(usersFile, [...users, user]);
  return toPublicUser(user);
}

export async function verifyUserLogin(email: string, password: string) {
  const users = await readJsonFile<UserAccount[]>(usersFile, []);
  const user = users.find((item) => item.email === normaliseEmail(email));
  if (!user) return null;

  const suppliedHash = Buffer.from(hashPassword(password, user.salt), "hex");
  const storedHash = Buffer.from(user.passwordHash, "hex");
  if (suppliedHash.length !== storedHash.length || !timingSafeEqual(suppliedHash, storedHash)) {
    return null;
  }
  return toPublicUser(user);
}
