import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// Placeholder URL allows offline `prisma validate` and `prisma generate`
// without live YugabyteDB credentials. Actual runtime connections require DATABASE_URL.
const databaseUrl =
  process.env.DATABASE_URL ??
  'postgresql://placeholder:placeholder@127.0.0.1:5432/ai_workspace?schema=public';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: databaseUrl,
  },
});
