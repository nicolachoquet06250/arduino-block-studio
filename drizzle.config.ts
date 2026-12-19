import { defineConfig } from 'drizzle-kit'
// Génération des migrations uniquement ; DATABASE_URL vient de l'environnement.
export default defineConfig({
  schema: './server/db/schema.ts',
  out: './server/db/migrations',
  dialect: 'mysql',
  dbCredentials: { url: process.env.DATABASE_URL ?? 'mysql://localhost:3306/arduino_block_studio' },
})
