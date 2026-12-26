import { Meta, Title } from "@solidjs/meta";
import { createAsync } from "@solidjs/router";
import clsx from "clsx";
import {
	createMemo,
	createSignal,
	For,
	type JSX,
	onCleanup,
	onMount,
	Show,
} from "solid-js";
import {
	ancestors,
	edges,
	GRAPH_H,
	GRAPH_W,
	type GraphEdge,
	type GraphNode,
	type ProofLink,
	nodes,
	pathToRoot,
} from "./graph";
import { createLocale, type Locale, type Translate } from "./i18n";
import "./evidence.css";

const NODE_W = 170;
/** Horizontal room the graph may use; mirrors .ev-graph-scroll in CSS. */
const graphRoom = () => Math.min(1140, window.innerWidth - 32);
const byId = new Map(nodes.map((n) => [n.id, n]));
const CORE_BOX = { x: 40, y: 100, w: 220, h: 530 };

const GROUPS: { key: string; ids: string[] }[] = [
	{ key: "core", ids: ["minisign", "openpgp", "sshsig"] },
	{ key: "hub", ids: ["github", "nyaw", "aeon"] },
	{ key: "email", ids: ["m-i", "m-linux", "m-orcid"] },
	{ key: "work", ids: ["nixpkgs", "eunomia", "vaultix", "btrfs", "orcid"] },
];

type Selection = { type: "node"; id: string } | { type: "edge"; id: string };

function anchor(n: GraphNode, side: "in" | "out"): [number, number] {
	if (n.kind === "core") return [CORE_BOX.x + CORE_BOX.w, n.y + 180];
	const half = (n.w ?? NODE_W) / 2;
	return [side === "out" ? n.x + half : n.x - half, n.y];
}

function edgeGeometry(e: GraphEdge) {
	const [x1, y1] = anchor(byId.get(e.from)!, "out");
	const [x2, y2] = anchor(byId.get(e.to)!, "in");
	const dx = Math.max(40, (x2 - x1) / 2);
	return {
		d: `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`,
		mx: (x1 + x2) / 2,
		my: (y1 + y2) / 2,
	};
}

const edgeScope = (e: GraphEdge) => e.text?.scope ?? `edges.${e.id}`;

interface Texts {
	t: Translate;
	has: (key: string) => boolean;
}

const nodeLabel = (x: Texts, n: GraphNode) =>
	x.has(`nodes.${n.id}.label`) ? x.t(`nodes.${n.id}.label`) : n.label;
const nodeSub = (x: Texts, n: GraphNode) =>
	x.has(`nodes.${n.id}.sub`) ? x.t(`nodes.${n.id}.sub`) : n.sub;
const edgeTitle = (x: Texts, e: GraphEdge) => x.t(`${edgeScope(e)}.title`, e.text?.args);
const linkLabel = (x: Texts, l: ProofLink) =>
	"label" in l ? l.label : x.t(`links.${l.key}`, l.args);

export default function Evidence() {
	const { locale, setLocale, t, has } = createLocale();
	const x: Texts = { t, has };
	const [sel, setSel] = createSignal<Selection>({ type: "node", id: "nixpkgs" });
	const [hover, setHover] = createSignal<string | null>(null);
	const [scale, setScale] = createSignal(1);

	onMount(() => {
		const fit = () => setScale(Math.min(1, graphRoom() / GRAPH_W));
		fit();
		window.addEventListener("resize", fit);
		onCleanup(() => window.removeEventListener("resize", fit));
	});

	const lit = createMemo(() => {
		const s = sel();
		if (s.type === "edge" && !hover()) {
			const e = edges.find((y) => y.id === s.id)!;
			return { nodes: new Set([e.from, e.to]), edges: new Set([e.id]) };
		}
		const id = hover() ?? (s.type === "node" ? s.id : null);
		if (!id) return null;
		const anc = ancestors(id);
		anc.add(id);
		return {
			nodes: anc,
			edges: new Set(edges.filter((e) => anc.has(e.from) && anc.has(e.to)).map((e) => e.id)),
		};
	});
	const path = createMemo(() => {
		const s = sel();
		return s.type === "node" ? pathToRoot(s.id) : [];
	});
	const pathIds = createMemo(() => new Set(path().map((e) => e.id)));
	const isSelected = (type: Selection["type"], id: string) => {
		const s = sel();
		return s.type === type && s.id === id;
	};
	/** The node under which the mobile list shows the detail panel. */
	const anchorNode = () => {
		const s = sel();
		return s.type === "node" ? s.id : edges.find((e) => e.id === s.id)?.to;
	};

	const nodeState = (id: string) => {
		const l = lit();
		if (!l) return "";
		const keyUnderLitCore = byId.get(id)?.kind === "key" && l.nodes.has("core");
		return l.nodes.has(id) || keyUnderLitCore ? "is-lit" : "is-dim";
	};
	const edgeState = (e: GraphEdge) => {
		const l = lit();
		if (pathIds().has(e.id) || isSelected("edge", e.id)) return "is-path";
		if (!l) return "";
		return l.edges.has(e.id) ? "is-lit" : "is-dim";
	};

	const panel = () => {
		const s = sel();
		return s.type === "node" ? (
			<NodeDetail x={x} node={byId.get(s.id)!} path={path()} onEdge={(id) => setSel({ type: "edge", id })} />
		) : (
			<EdgeDetail x={x} edge={edges.find((e) => e.id === s.id)!} />
		);
	};

	return (
		<>
			<Title>{t("ui.docTitle")}</Title>
			<Meta name="robots" content="noindex" />
			<Meta name="description" content={t("ui.description")} />
			<article
				class="evidence-page"
				aria-labelledby="evidence-title"
				lang={locale() === "zh" ? "zh-CN" : "en"}
				data-ev-lang={locale()}
			>
				<header class="ev-head">
					<div class="ev-head-top">
						<p class="ev-byline">{t("ui.byline")}</p>
						<LangSwitch locale={locale()} label={t("ui.language")} onChange={setLocale} />
					</div>
					<h1 id="evidence-title">{t("ui.title")}</h1>
				</header>

				<div class="ev-graph-scroll">
					<div
						class="ev-graph"
						style={{ width: `${GRAPH_W}px`, height: `${GRAPH_H}px`, zoom: scale() }}
					>
						<svg class="ev-edges" viewBox={`0 0 ${GRAPH_W} ${GRAPH_H}`} aria-hidden="true">
							<For each={edges}>
								{(e) => <path class={`ev-edge is-${e.status} ${edgeState(e)}`} d={edgeGeometry(e).d} />}
							</For>
						</svg>

						<div
							class={`ev-core ${nodeState("core")}`}
							style={{
								left: `${CORE_BOX.x}px`,
								top: `${CORE_BOX.y}px`,
								width: `${CORE_BOX.w}px`,
								height: `${CORE_BOX.h}px`,
							}}
						>
							<span>{nodeLabel(x, byId.get("core")!)}</span>
						</div>

						<For each={nodes.filter((n) => n.kind !== "core")}>
							{(n) => (
								<button
									type="button"
									class={clsx(`ev-node kind-${n.kind}`, nodeState(n.id), isSelected("node", n.id) && "is-selected")}
									style={{ left: `${n.x}px`, top: `${n.y}px`, width: `${n.w ?? NODE_W}px` }}
									onClick={() => setSel({ type: "node", id: n.id })}
									onMouseEnter={() => setHover(n.id)}
									onMouseLeave={() => setHover(null)}
									onFocus={() => setHover(n.id)}
									onBlur={() => setHover(null)}
								>
									<NodeFace x={x} node={n} />
								</button>
							)}
						</For>

						<For each={edges}>
							{(e) => {
								const g = edgeGeometry(e);
								return (
									<button
										type="button"
										class={clsx(`ev-edge-label is-${e.status}`, {
											"is-selected": isSelected("edge", e.id),
											"is-dim": edgeState(e) === "is-dim",
										})}
										style={{ left: `${g.mx}px`, top: `${g.my}px` }}
										onClick={() => setSel({ type: "edge", id: e.id })}
										title={edgeTitle(x, e)}
									>
										{e.label}
									</button>
								);
							}}
						</For>
					</div>
				</div>

				<div class="ev-list">
					<For each={GROUPS}>
						{(group) => (
							<section class="ev-list-group">
								<h2>{t(`ui.groups.${group.key}`)}</h2>
								<For each={group.ids}>
									{(id) => {
										const n = byId.get(id)!;
										const incoming = edges.filter((e) => e.to === id);
										return (
											<div class={`ev-list-item ${nodeState(id)}`}>
												<button
													type="button"
													class={clsx(`ev-node kind-${n.kind}`, isSelected("node", id) && "is-selected")}
													onClick={() => setSel({ type: "node", id })}
												>
													<NodeFace x={x} node={n} />
												</button>
												<Show when={incoming.length}>
													<div class="ev-list-edges">
														<For each={incoming}>
															{(e) => (
																<button
																	type="button"
																	class={clsx(`ev-edge-label is-${e.status}`, {
																		"is-selected": isSelected("edge", e.id),
																		"is-path": pathIds().has(e.id),
																	})}
																	onClick={() => setSel({ type: "edge", id: e.id })}
																>
																	← {nodeLabel(x, byId.get(e.from)!)} · {e.label}
																</button>
															)}
														</For>
													</div>
												</Show>
												<Show when={anchorNode() === id}>
													<section class="ev-panel ev-panel-inline" aria-live="polite">
														{panel()}
													</section>
												</Show>
											</div>
										);
									}}
								</For>
							</section>
						)}
					</For>
				</div>

				<section class="ev-panel ev-panel-main" aria-live="polite">
					{panel()}
				</section>

				<footer class="evidence-notes">
					<span class="evidence-notes-title">{t("ui.notesTitle")}</span>
					<div>
						<p>{t("ui.notes.0")}</p>
						<p>{t("ui.notes.1")}</p>
					</div>
				</footer>
			</article>
		</>
	);
}

function LangSwitch(props: { locale: Locale; label: string; onChange: (l: Locale) => void }) {
	const options: { value: Locale; text: string }[] = [
		{ value: "zh", text: "中文" },
		{ value: "en", text: "EN" },
	];
	return (
		<div class="ev-lang" role="group" aria-label={props.label}>
			<For each={options}>
				{(o) => (
					<button
						type="button"
						lang={o.value === "zh" ? "zh-CN" : "en"}
						aria-pressed={props.locale === o.value}
						onClick={() => props.onChange(o.value)}
					>
						{o.text}
					</button>
				)}
			</For>
		</div>
	);
}

function NodeFace(props: { x: Texts; node: GraphNode }): JSX.Element {
	return (
		<>
			<span class="ev-node-kind">{props.node.kind}</span>
			<span class="ev-node-label">{nodeLabel(props.x, props.node)}</span>
			<Show when={nodeSub(props.x, props.node)}>
				{(sub) => <span class="ev-node-sub">{sub()}</span>}
			</Show>
		</>
	);
}

function Links(props: { x: Texts; links?: ProofLink[] | undefined }) {
	return (
		<Show when={props.links?.length}>
			<p class="ev-links">
				<For each={props.links}>
					{(l) => (
						<a href={l.url} target="_blank" rel="noreferrer">
							{linkLabel(props.x, l)} ↗
						</a>
					)}
				</For>
			</p>
		</Show>
	);
}

function NodeDetail(props: { x: Texts; node: GraphNode; path: GraphEdge[]; onEdge: (id: string) => void }) {
	const t = () => props.x.t;
	return (
		<div class="ev-detail">
			<p class="ev-detail-kind">{props.node.kind}</p>
			<h2>{nodeLabel(props.x, props.node)}</h2>
			<p>{t()(`nodes.${props.node.id}.detail`)}</p>
			<Show when={props.node.fingerprint}>
				<p class="ev-fpr">
					<span>{t()("ui.fingerprint")}</span>
					<code>{props.node.fingerprint}</code>
				</p>
			</Show>
			<Show when={props.node.keyText || props.node.keyUrl}>
				<KeyText x={props.x} node={props.node} />
			</Show>
			<Links x={props.x} links={props.node.links} />
			<Show when={props.path.length}>
				<h3>{t()("ui.path")}</h3>
				<ol class="ev-path">
					<For each={props.path}>
						{(e) => (
							<li class={`is-${e.status}`}>
								<button type="button" onClick={() => props.onEdge(e.id)}>
									<span>{nodeLabel(props.x, byId.get(e.from)!)}</span>
									<span class="ev-path-arrow">
										<i aria-hidden="true">→</i>
										{e.label}
										<i aria-hidden="true">→</i>
									</span>
									<span>{nodeLabel(props.x, byId.get(e.to)!)}</span>
								</button>
								<Steps x={props.x} edge={e} />
							</li>
						)}
					</For>
				</ol>
			</Show>
		</div>
	);
}

function EdgeDetail(props: { x: Texts; edge: GraphEdge }) {
	return (
		<div class="ev-detail">
			<p class="ev-detail-kind">
				{nodeLabel(props.x, byId.get(props.edge.from)!)} → {nodeLabel(props.x, byId.get(props.edge.to)!)}
				<span class={`ev-badge is-${props.edge.status}`}>
					{props.x.t(`ui.status.${props.edge.status}`)}
				</span>
			</p>
			<h2>{edgeTitle(props.x, props.edge)}</h2>
			<Steps x={props.x} edge={props.edge} />
		</div>
	);
}

function Steps(props: { x: Texts; edge: GraphEdge }) {
	return (
		<ol class="ev-steps">
			<For each={props.edge.steps}>
				{(s, i) => (
					<li class={s.pending ? "is-pending" : undefined}>
						<p>
							<Show when={s.pending}>
								<span class="ev-badge is-pending">{props.x.t("ui.status.pending")}</span>{" "}
							</Show>
							{props.x.t(`${edgeScope(props.edge)}.steps.${i()}`, props.edge.text?.args)}
						</p>
						<Show when={s.cmd}>
							<pre>
								<code>{s.cmd}</code>
							</pre>
						</Show>
						<Links x={props.x} links={s.links} />
					</li>
				)}
			</For>
		</ol>
	);
}

function KeyText(props: { x: Texts; node: GraphNode }) {
	const [open, setOpen] = createSignal(false);
	// Fetched lazily, the first time the <details> is opened.
	const remote = createAsync(async () => {
		const url = open() && !props.node.keyText ? props.node.keyUrl : undefined;
		if (!url) return undefined;
		try {
			const res = await fetch(url);
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			return { text: await res.text() };
		} catch (error) {
			return { error };
		}
	});
	const body = () => {
		if (props.node.keyText) return props.node.keyText;
		const r = remote();
		if (r && "error" in r) return props.x.t("ui.loadFailed", { error: String(r.error) });
		return r?.text ?? props.x.t("ui.loading");
	};
	return (
		<details class="ev-key" onToggle={(ev) => setOpen(ev.currentTarget.open)}>
			<summary>{props.x.t("ui.keyText")}</summary>
			<Show when={props.node.keyUrl}>
				<a href={props.node.keyUrl} target="_blank" rel="noreferrer">
					{props.x.t("ui.source")} ↗
				</a>
			</Show>
			<pre>{body()}</pre>
		</details>
	);
}
