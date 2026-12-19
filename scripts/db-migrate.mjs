#!/usr/bin/env node
// Applique les migrations Drizzle versionnées (server/db/migrations) à la
// base MySQL Alwaysdata. DATABASE_URL vient de l'environnement, jamais du
// dépôt. Échec = code de sortie non nul : le déploiement doit être bloqué.
import { drizzle } from 'drizzle-orm/mysql2'
import { migrate } from 'drizzle-orm/mysql2/migrator'
import mysql from 'mysql2/promise'

const url = process.env.DATABASE_URL || process.env.NUXT_DATABASE_URL
if (!url) {
  console.error('DATABASE_URL manquante : créez la base MySQL Alwaysdata puis posez la variable (voir docs/technique/variables-environnement-saas.md).')
  process.exit(1)
}
const connection = await mysql.createConnection(url)
try {
  await migrate(drizzle(connection), { migrationsFolder: 'server/db/migrations' })
  console.log('Migrations Drizzle appliquées.')
} finally {
  await connection.end()
}
