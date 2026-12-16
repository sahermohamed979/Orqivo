import 'dotenv/config';
import { defineConfig } from 'prisma/config';

const databaseUrl = process.env.DIRECT_URL;

if (databaseUrl) {
  if (!URL.canParse(databaseUrl)) {
    throw new Error('Invalid Prisma datasource URL');
  }

  const url = new URL(databaseUrl);

  const local = ['localhost', '127.0.0.1', '[::1]'].includes(
    url.hostname,
  );

  const strict =
    !local ||
    ['production', 'staging'].includes(
      process.env.NODE_ENV ?? '',
    );

  const params = url.searchParams;

  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    (strict &&
      (params.getAll('sslmode').length !== 1 ||
        params.get('sslmode') !== 'require' ||
        params.getAll('sslaccept').length !== 1 ||
        params.get('sslaccept') !== 'strict' ||
        params.getAll('sslcert').length !== 1 ||
        !params.get('sslcert') ||
        params.has('sslrootcert') ||
        params.has('ssl') ||
        params.has('host')))
  ) {
    throw new Error(
      'Remote Prisma migrations require strict TLS verification.',
    );
  }
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  ...(databaseUrl
    ? { datasource: { url: databaseUrl } }
    : {}),
});