import fs from "node:fs";
import { createRequire, syncBuiltinESMExports } from "node:module";
import path from "node:path";

// OpenNext 1.21 copies pnpm directory links verbatim. On Windows those
// links point back at .next/standalone and bypass the adapter's patches.
// Rebase only these links inside the build process, leaving packages intact.
if (process.platform === "win32") {
  const standalone = path.resolve(".next/standalone") + path.sep;
  const bundles = ["middleware", "server-functions/default"].map((dir) =>
    path.resolve(".open-next", dir) + path.sep,
  );
  const symlink = fs.symlinkSync;
  fs.symlinkSync = (target, link, type) => {
    if (typeof target === "string" && typeof link === "string" && !type) {
      const source = path.resolve(path.dirname(link), target);
      const bundle = bundles.find((root) => path.resolve(link).startsWith(root));
      if (bundle && source.startsWith(standalone) && fs.statSync(source).isDirectory()) {
        const local = path.join(bundle, path.relative(standalone, source));
        return symlink(local, link, "junction");
      }
    }
    return symlink(target, link, type);
  };
  syncBuiltinESMExports();
}

const manifest = "@opennextjs/cloudflare/package.json";
const { bin } = createRequire(import.meta.url)(manifest);
const cli = new URL(bin["opennextjs-cloudflare"], import.meta.resolve(manifest));
process.argv.splice(2, 0, "build");
await import(cli.href);
