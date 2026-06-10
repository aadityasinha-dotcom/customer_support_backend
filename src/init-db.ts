import { sql } from "./db.js";

export async function initializeDatabase() {
  await sql`
    CREATE EXTENSION IF NOT EXISTS "pgcrypto"
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS conversations (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS messages (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      conversation_id UUID NOT NULL
        REFERENCES conversations(id)
        ON DELETE CASCADE,

      sender VARCHAR(10) NOT NULL,
      text TEXT NOT NULL,
      timestamp TIMESTAMP DEFAULT NOW()
    )
  `;
}
