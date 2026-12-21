import path from 'node:path';
import dotenv from 'dotenv';
import { defineConfig as ormConfig } from '@prisma/orm-postgres/config';
import { definePrismaConfig } from 'prisma/config';

dotenv.config({ quiet: true });
dotenv.config({ path: path.resolve(process.cwd(), '../.env.local'), quiet: true });

export default definePrismaConfig({
  orm: ormConfig({
    contract: "./src/prisma/contract.prisma",
    db: {
      connection: process.env['DATABASE_URL']!,
    },
  }),
});
