import { existsSync } from "node:fs";
import { join } from "node:path";

/** Build sırasında /public altında dosya var mı? Yoksa placeholder çerçeve gösterilir. */
export function publicAssetExists(src: string): boolean {
  return existsSync(join(process.cwd(), "public", src));
}
