import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { brotliDecompressSync } from "node:zlib";
import { createProcessor } from "@mdx-js/mdx";
import { toString } from "mdast-util-to-string";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import subsetFont from "subset-font";
import { visit } from "unist-util-visit";

const parser = createProcessor({ remarkPlugins: [remarkGfm, remarkMath] });
const source = readFileSync("scripts/fonts/GenRyuMin2TW-R.ttf.br");
const fontHash = createHash("sha256").update(source);
let font: Buffer | undefined;

export async function serifSubset(title: string, content: string) {
  const text = [title];
  visit(parser.parse(content), (node) => {
    // The MDX pipeline shifts headings down one level. H2 through H4 use the serif face.
    if ((node.type === "heading" && node.depth <= 3) || node.type === "blockquote") {
      text.push(toString(node));
    }
    if (node.type === "footnoteReference") text.push("Footnotes");
  });

  const chars = [...new Set(text.join(" ").replace(/\s/g, " "))].sort().join("");
  const hash = fontHash.copy().update(chars).digest("hex").slice(0, 16);
  const url = `/fonts/serif/${hash}.woff2`;
  if (!existsSync(`public${url}`)) {
    font ??= brotliDecompressSync(source);
    const bytes = await subsetFont(font, chars, { targetFormat: "woff2", preserveNameIds: [13, 14] });
    mkdirSync("public/fonts/serif", { recursive: true });
    writeFileSync(`public${url}`, bytes);
  }
  return url;
}
