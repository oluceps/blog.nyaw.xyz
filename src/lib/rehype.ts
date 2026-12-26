/** Build-time rehype plugins for post MDX (wired up in vite.config.ts). */

type HastNode = {
	type: string;
	tagName?: string;
	value?: string;
	properties?: Record<string, unknown>;
	children?: HastNode[];
};

const element = (tagName: string, className: string, children: HastNode[]): HastNode => ({
	type: "element",
	tagName,
	properties: { className: [className] },
	children,
});

function walk(node: HastNode, visit: (node: HastNode) => void): void {
	visit(node);
	for (const child of node.children ?? []) walk(child, visit);
}

function textOf(node: HastNode): string {
	return node.type === "text" ? (node.value ?? "") : (node.children ?? []).map(textOf).join("");
}

/** Copy of a footnote's content for reuse in the text: no back-links, no duplicate ids. */
function forNote(node: HastNode): HastNode | undefined {
	if (node.properties?.dataFootnoteBackref !== undefined) return undefined;
	const { id: _id, ...properties } = node.properties ?? {};
	return {
		...node,
		...(node.properties && { properties }),
		...(node.children && {
			children: node.children.map(forNote).filter((c): c is HastNode => c !== undefined),
		}),
	};
}

/**
 * Repeats each GFM footnote as `<span class="sidenote">` right after its
 * reference. post.css floats it into the margin on wide screens; on narrow
 * ones Page.tsx opens it inline when the reference is tapped. Only notes made
 * of plain paragraphs are repeated; the footnotes section is marked
 * `data-sidenotes` (hidden where margin notes show) when all of them were.
 */
export function rehypeSidenotes() {
	return (tree: HastNode) => {
		const notes = new Map<string, HastNode[]>();
		let section: HastNode | undefined;
		let total = 0;
		walk(tree, (node) => {
			if (node.tagName === "section" && node.properties?.dataFootnotes !== undefined) section = node;
			const id = String(node.properties?.id ?? "");
			if (node.tagName !== "li" || !id.startsWith("user-content-fn-")) return;
			total++;
			const blocks = (node.children ?? []).filter((c) => c.type !== "text" || c.value?.trim());
			if (!blocks.every((b) => b.tagName === "p")) return;
			const content = blocks.flatMap((p, i) => [
				...(i > 0 ? [{ type: "element", tagName: "br", properties: {}, children: [] }] : []),
				...(p.children ?? []),
			]);
			notes.set(id, content.map(forNote).filter((c): c is HastNode => c !== undefined));
		});
		if (notes.size === 0) return;

		walk(tree, (node) => {
			if (!node.children || node === section) return;
			node.children = node.children.flatMap((child) => {
				const ref = child.tagName === "sup"
					? child.children?.find((c) => c.properties?.dataFootnoteRef !== undefined)
					: undefined;
				const content = notes.get(String(ref?.properties?.href ?? "").replace(/^#/, ""));
				if (!ref || !content) return [child];
				const num = element("span", "sidenote-num", [{ type: "text", value: textOf(ref) }]);
				return [child, element("span", "sidenote", [num, ...structuredClone(content)])];
			});
		});
		if (section && notes.size === total) section.properties = { ...section.properties, dataSidenotes: "" };
	};
}

/** Marks highlighted code blocks with their line count (`data-lines`), so long ones can be folded server-side. */
export function rehypeCodeLines() {
	return (tree: HastNode) => {
		walk(tree, (node) => {
			if (node.tagName !== "pre") return;
			const code = node.children?.find((c) => c.tagName === "code");
			if (!code) return;
			const lines = textOf(code).replace(/\n$/, "").split("\n").length;
			node.properties = { ...node.properties, dataLines: lines };
		});
	};
}
