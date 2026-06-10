import { Client } from "pg";

const client = new Client({
  host: "ep-noisy-hall-ap2nbrzv-pooler.c-7.us-east-1.aws.neon.tech",
  user: "neondb_owner",
  password: "YOUR_PASSWORD",
  database: "neondb",
  port: 5432,
  ssl: {
    rejectUnauthorized: false,
  },
});

await client.connect();

const result = await client.query("SELECT NOW()");
console.log(result.rows);

await client.end();
