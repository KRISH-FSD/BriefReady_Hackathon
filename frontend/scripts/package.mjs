import { readFile, writeFile, readdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { join } from "node:path";

const root = "dist-static";
const file = join(root, "index.html");
const html = await readFile(file, "utf8");
assert.match(html, /src="\.\/assets\//);
assert.doesNotMatch(html, /(?:src|href)="(?:\/|https?:)/);
const policy =
  "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'none'; base-uri 'none'; form-action 'none'";
await writeFile(
  file,
  html.replace(
    "<head>",
    '<head>\n    <meta http-equiv="Content-Security-Policy" content="' +
      policy +
      '">',
  ),
);
const notices = [];
for (const dependency of [
  "react",
  "react-dom",
  "scheduler",
  "lucide-react",
  "@fontsource-variable/inter",
]) {
  notices.push(
    dependency +
      "\n" +
      (await readFile(join("node_modules", dependency, "LICENSE"), "utf8")),
  );
}
await writeFile(join(root, "licenses.txt"), notices.join("\n\n"));
for (const path of await readdir(root, { recursive: true })) {
  const name = path.replaceAll("\\", "/");
  assert.match(
    name,
    /^(?:index\.html|licenses\.txt|assets(?:\/[\w .-]+\.(?:css|js|woff2|gif))?)$/,
    "Unexpected file: " + name,
  );
}
console.log("Static release checked. Serve dist-static over HTTP or HTTPS.");
