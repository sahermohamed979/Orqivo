import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Read-only build output. Public pages require neither a bucket nor a live API.
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
});
