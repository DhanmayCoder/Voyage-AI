const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

async function build() {
  await esbuild.build({
    entryPoints: [path.resolve(__dirname, 'src/index.ts')],
    bundle: true,
    platform: 'node',
    target: 'node22',
    format: 'cjs',
    outfile: path.resolve(__dirname, 'dist/index.js'),
    sourcemap: false,
    logLevel: 'info',
  });

  // Copy Prisma schema & query engine binaries into dist/ so Vercel Functions can find them next to index.js
  const prismaClientDirs = [
    path.resolve(__dirname, 'node_modules/.prisma/client'),
    path.resolve(__dirname, '../node_modules/.prisma/client'),
  ];
  const clientDir = prismaClientDirs.find((dir) => fs.existsSync(dir));

  if (clientDir) {
    const distDir = path.resolve(__dirname, 'dist');
    const rootDir = __dirname;
    for (const file of fs.readdirSync(clientDir)) {
      if (
        file === 'schema.prisma' ||
        file.includes('query_engine') ||
        file.includes('libquery_engine')
      ) {
        fs.copyFileSync(path.join(clientDir, file), path.join(distDir, file));
        fs.copyFileSync(path.join(clientDir, file), path.join(rootDir, file));
        console.log(`Copied Prisma artifact: ${file} -> dist/${file} & ${file}`);
      }
    }
  } else {
    console.warn('⚠️  Could not locate .prisma/client directory to copy engine binaries');
  }
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
