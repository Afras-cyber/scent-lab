// Creates or updates a staff account (there is no sign-up page).
//
//   npm run admin:create -- --email you@example.com --name "Your Name" [--role staff|admin]
//
// Asks for the password without echoing it, or reads ADMIN_PASSWORD. Uses the
// Supabase URL and secret key from .env.local (or the environment), so it
// writes to whichever project those point at.

import { stdin, stdout } from "node:process";
import { parseArgs } from "node:util";

import { hash } from "@node-rs/argon2";
import { createClient } from "@supabase/supabase-js";

try {
  process.loadEnvFile(".env.local");
} catch {
  // No .env.local: use the environment as is.
}

const { values } = parseArgs({
  options: {
    email: { type: "string" },
    name: { type: "string" },
    role: { type: "string", default: "staff" },
  },
});

const email = values.email?.trim().toLowerCase();
const name = values.name?.trim();
const role = values.role;
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !name) {
  console.error(
    'Usage: npm run admin:create -- --email you@example.com --name "Your Name" [--role staff|admin]',
  );
  process.exit(1);
}
if (role !== "staff" && role !== "admin") {
  console.error("--role must be staff or admin");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
if (!url || !secretKey) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set");
  process.exit(1);
}

function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let input = "";
    const onData = (char: string) => {
      if (char === "\r" || char === "\n" || char === "\u0004") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.off("data", onData);
        stdout.write("\n");
        resolve(input);
      } else if (char === "\u0003") {
        process.exit(130);
      } else if (char === "\u007f") {
        input = input.slice(0, -1);
      } else {
        input += char;
      }
    };
    stdin.on("data", onData);
  });
}

let password = process.env.ADMIN_PASSWORD ?? "";
if (!password) {
  if (!stdin.isTTY) {
    console.error("Set ADMIN_PASSWORD or run in a terminal");
    process.exit(1);
  }
  password = await askHidden("Password (12+ characters): ");
  if ((await askHidden("Repeat password: ")) !== password) {
    console.error("Passwords do not match");
    process.exit(1);
  }
}
if (password.length < 12) {
  console.error("Use at least 12 characters");
  process.exit(1);
}

const db = createClient(url, secretKey, { auth: { persistSession: false } });
const { error } = await db.from("admin_users").upsert(
  {
    email,
    name,
    role,
    password_hash: await hash(password),
    // Signs out the account's sessions, as a password change in the panel does.
    password_changed_at: new Date().toISOString(),
    is_active: true,
    failed_login_count: 0,
    locked_until: null,
  },
  { onConflict: "email" },
);
if (error) {
  console.error("Could not save the account:", error.message);
  process.exit(1);
}
console.log(`Saved ${role} account for ${email} on ${new URL(url).host}`);
