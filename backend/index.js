// Entrypoint for Vercel Services (@vercel/backends): loads the esbuild-bundled app from dist/index.js
const app = require('./dist/index.js');
module.exports = app.default || app;
