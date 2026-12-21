// Score the pre-upgrade source without changing branches or writing files.
import { registerHooks, stripTypeScriptTypes } from "node:module";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { relative } from "node:path";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
registerHooks({
  load(url, ctx, next) {
    if (url.startsWith("file:")) {
      const sourcePath = relative(process.cwd(), fileURLToPath(url)).replaceAll(
        "\\",
        "/",
      );
      if (
        sourcePath.startsWith("frontend/src/") &&
        /\.(ts|json)$/.test(sourcePath)
      ) {
        const data = execFileSync("git", ["show", "07ccb09:" + sourcePath], {
          encoding: "utf8",
        });
        return {
          format: sourcePath.endsWith(".ts") ? "module" : "json",
          source: sourcePath.endsWith(".ts")
            ? stripTypeScriptTypes(data)
            : data,
          shortCircuit: true,
        };
      }
    }
    return next(url, ctx);
  },
});
process.argv.push("--fresh", "--validation");
await import("./tasks.mjs");
