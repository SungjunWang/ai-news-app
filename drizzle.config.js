import { defineConfig } from 'drizzle-kit'

// drizzle-kit은 Next.js처럼 .env.local을 자동으로 읽지 않으므로 직접 로드
process.loadEnvFile('.env.local')

export default defineConfig({
  schema: './lib/db/schema.js',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
})
