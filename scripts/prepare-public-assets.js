const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const publicDir = path.join(root, "public");
const siteBundle = path.join(publicDir, "ygx-site.js");

fs.mkdirSync(publicDir, { recursive: true });

const sourceFiles = ["data.js", "app.js"];
const bundle = sourceFiles
  .map(file => fs.readFileSync(path.join(root, file), "utf8"))
  .join("\n;\n");

fs.writeFileSync(siteBundle, bundle);
console.log(`Prepared ${path.relative(root, siteBundle)} for static export.`);
