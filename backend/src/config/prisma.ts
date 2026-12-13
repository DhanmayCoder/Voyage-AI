import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

// Hint @vercel/nft to bundle Prisma schema and Linux engine alongside dist/index.js and index.js
const engineCandidates = [
  path.join(__dirname, 'libquery_engine-rhel-openssl-3.0.x.so.node'),
  path.join(__dirname, 'dist', 'libquery_engine-rhel-openssl-3.0.x.so.node'),
];
const schemaCandidates = [
  path.join(__dirname, 'schema.prisma'),
  path.join(__dirname, 'dist', 'schema.prisma'),
];
const foundEngine = engineCandidates.find((p) => fs.existsSync(p));
if (process.env.VERCEL && foundEngine && !process.env.PRISMA_QUERY_ENGINE_LIBRARY) {
  process.env.PRISMA_QUERY_ENGINE_LIBRARY = foundEngine;
}
void schemaCandidates;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const datasourceUrl =
  process.env.DATABASE_URL_POOLED ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.DATABASE_URL;

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  ...(datasourceUrl ? { datasources: { db: { url: datasourceUrl } } } : {}),
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export default prisma;
