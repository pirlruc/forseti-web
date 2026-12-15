import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const MAX_JS_GZIP_BYTES = 120 * 1024;
const MAX_CSS_GZIP_BYTES = 25 * 1024;

const assetsDir = "dist/assets";
let jsGzip = 0;
let cssGzip = 0;

for (const name of readdirSync(assetsDir)) {
  const raw = readFileSync(join(assetsDir, name));
  const gz = gzipSync(raw).length;
  if (name.endsWith(".js")) {
    jsGzip += gz;
  } else if (name.endsWith(".css")) {
    cssGzip += gz;
  }
}

process.stdout.write(
  `bundle budget: js=${String(jsGzip)}B (limit ${String(MAX_JS_GZIP_BYTES)}B), ` +
    `css=${String(cssGzip)}B (limit ${String(MAX_CSS_GZIP_BYTES)}B)\n`,
);

if (jsGzip === 0 || jsGzip > MAX_JS_GZIP_BYTES) {
  process.stderr.write(`JS gzipped bundle out of budget: ${String(jsGzip)}B\n`);
  process.exit(1);
}
if (cssGzip === 0 || cssGzip > MAX_CSS_GZIP_BYTES) {
  process.stderr.write(`CSS gzipped bundle out of budget: ${String(cssGzip)}B\n`);
  process.exit(1);
}
