import {
	createEffect,
	createMemo,
	createSignal,
	For,
	Show,
	Suspense,
} from "solid-js";
import { A, createAsync } from "@solidjs/router";
import cfg from "../constant";
import { Link, Meta, Title } from "@solidjs/meta";
import { useTaxoJumpState, useTaxoTypeState } from "./PageState";
import {
	type MateriaType,
	preprocessed as raw,
	getSeason,
	seasonColors,
	seasonNames,
} from "./Arti";
import Spinner from "./Spinner";
import clsx from "clsx";

export enum Bi {
	tag = 0,
	cat = 1,
}

export default function Taxo() {
	const { setTaxoType, taxoType } = useTaxoTypeState();
	const [mode, setMode] = createSignal<"cat" | "tag">(
		taxoType.type === Bi.tag ? "tag" : "cat",
	);
	const [selected, setSelected] = createSignal<string | null>(
		taxoType.extra || null,
	);
	const [hoverCell, setHoverCell] = createSignal<string | null>(null);
	const [hoverPost, setHoverPost] = createSignal<MateriaType[0] | null>(null);

	const { setTaxoJump, taxoJump } = useTaxoJumpState();

	createEffect(() => {
		setMode(taxoType.type === Bi.tag ? "tag" : "cat");
	});

	createEffect(() => {
		if (taxoType.extra && taxoType.extra !== selected()) {
			setSelected(taxoType.extra);
		}
	});

	const [element, setElement] = createSignal<HTMLDivElement>();
	createEffect(() => {
		if (element() && taxoJump.id) {
			setSelected(taxoJump.id);
			setTaxoJump({ id: undefined });
		}
	});

	const rawData = createAsync(
		async () => {
			const preprocessed = await raw;

			const cateArtisMap: Map<string, MateriaType> = new Map();
			const tagArtisMap: Map<string, MateriaType> = new Map();

			for (const a of preprocessed) {
				if (a.categories) {
					for (const c of a.categories) {
						const existing = cateArtisMap.get(c) ?? [];
						existing.push(a);
						cateArtisMap.set(c, existing);
					}
				}
				if (a.tags) {
					for (const t of a.tags) {
						const existing = tagArtisMap.get(t) ?? [];
						existing.push(a);
						tagArtisMap.set(t, existing);
					}
				}
			}

			return { posts: preprocessed, cate: cateArtisMap, tag: tagArtisMap };
		},
		{ deferStream: true },
	);

	const counts = createMemo(() => {
		const data = rawData();
		if (!data) return [];
		const map = mode() === "cat" ? data.cate : data.tag;
		return Array.from(map.entries())
			.map(([name, posts]) => ({ name, count: posts.length }))
			.toSorted((a, b) => b.count - a.count);
	});

	const filteredPosts = createMemo(() => {
		const data = rawData();
		if (!data) return [];
		const sel = selected();
		if (!sel) return data.posts;
		const map = mode() === "cat" ? data.cate : data.tag;
		return map.get(sel) ?? [];
	});

	const heatmapMatrix = createMemo(() => {
		const data = rawData();
		if (!data)
			return {
				years: [] as number[],
				matrix: [] as { y: number; months: (MateriaType[0] | null)[] }[],
			};
		const years = [
			...new Set(data.posts.map((p) => p.date.getFullYear())),
		].sort((a, b) => b - a);
		const matrix = years.map((y) => {
			const months: ((typeof data.posts)[0] | null)[] = Array.from(
				{ length: 12 },
				() => null,
			);
			data.posts
				.filter((p) => p.date.getFullYear() === y)
				.forEach((p) => {
					const m = p.date.getMonth();
					if (!months[m]) months[m] = p;
				});
			return { y, months };
		});
		return { years, matrix };
	});

	const articleRows = createMemo(() => {
		const posts = filteredPosts();
		const out: {
			post: (typeof posts)[0];
			yearChanged: boolean;
			seasonChanged: boolean;
		}[] = [];
		let prevY: number | null = null;
		let prevS: number | null = null;
		for (const p of posts) {
			const y = p.date.getFullYear();
			const s = getSeason(p.date);
			const yc = y !== prevY;
			const sc = yc || s !== prevS;
			out.push({ post: p, yearChanged: yc, seasonChanged: sc });
			prevY = y;
			prevS = s;
		}
		return out;
	});

	const matchSelected = (p: any) => {
		const sel = selected();
		if (!sel) return true;
		if (mode() === "cat") return p.categories?.includes(sel);
		return p.tags?.includes(sel);
	};

	const md = (d: Date) =>
		d.toLocaleDateString("en-US", { month: "2-digit", day: "2-digit" });

	const SeasonMark = (p: { date: Date; yearChanged: boolean }) => {
		const name = seasonNames[getSeason(p.date)]!;
		return (
			<div
				class={clsx(
					"inline-flex items-center gap-1.25 font-mono text-12 text-ink-3",
					p.yearChanged ? "mt-px mb-1" : "mt-2 mb-px",
				)}
			>
				<span class={`w-1.25 h-1.25 rounded-full ${seasonColors[name]}`} />
				{name}
			</div>
		);
	};

	return (
		<Suspense fallback={<Spinner />}>
			<Show when={rawData()}>
				{(_ctx) => (
					<div
						ref={setElement}
						class="flex flex-col h-[calc(100vh-40px)] overflow-hidden"
					>
						<Title>分类 - {cfg.title}</Title>
						<Link rel="canonical" href={cfg.base_url + "/taxonomy"} />
						<Meta property="og:url" content={cfg.base_url + "/taxonomy"} />
						<Meta property="og:title" content={`分类 - ${cfg.title}`} />
						<Meta property="og:description" content={cfg.description} />
						<Meta name="description" content={cfg.description} />
						<Meta name="twitter:card" content="summary" />
						<Meta name="twitter:title" content={`分类 - ${cfg.title}`} />
						<Meta name="twitter:description" content={cfg.description} />
						<Meta name="author" content={cfg.author} />

						{/* Segmented toggle */}
						<div class="flex justify-center py-3 px-9 shrink-0">
							<div class="inline-flex bg-surface border border-rule rounded-lg p-0.75">
								<For
									each={[
										{ k: "cat" as const, label: "目录", aside: "category" },
										{ k: "tag" as const, label: "标签", aside: "tags" },
									]}
								>
									{(opt) => (
										<button
											class={clsx(
												"flex items-baseline gap-1.5 px-4.5 py-1.25 font-sans text-15 border-none rounded-md cursor-pointer transition-all duration-base",
												mode() === opt.k
													? "bg-sprout-200 text-ink"
													: "bg-transparent text-ink-3",
											)}
											onClick={() => {
												setMode(opt.k);
												setSelected(null);
												setTaxoType({
													type: opt.k === "cat" ? Bi.cat : Bi.tag,
												});
											}}
										>
											{opt.label}
											<span class="font-mono text-12 opacity-60 tracking-[0.1em]">
												{opt.aside}
											</span>
										</button>
									)}
								</For>
							</div>
						</div>

						{/* Desktop: two-column body */}
						<div class="hidden md:grid grid-cols-[1fr_1px_260px] flex-1 min-h-0 w-full max-w-[1100px] mx-auto">
							{/* LEFT: heatmap + filtered article list */}
							<div class="flex flex-col min-h-0 px-7 pl-9">
								{/* Heatmap */}
								<div class="relative pb-3 border-b border-rule shrink-0">
									<div class="mb-2 font-mono text-12 text-ink-3 tracking-[0.2em]">
										ARCHIVE · {rawData()!.posts.length} ENTRIES ·{" "}
										{heatmapMatrix().years.length} YEARS
										<Show when={selected()}>
											<span class="text-sprout-700 ml-2.5">
												FILTERED · {filteredPosts().length}
											</span>
										</Show>
									</div>
									<div class="grid grid-cols-[32px_repeat(12,minmax(0,22px))] gap-3 mb-1.25">
										<div />
										<For each={["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]}>
											{(m) => (
												<div class="font-mono text-12 text-ink-3 text-center">
													{m}
												</div>
											)}
										</For>
									</div>
									<For each={heatmapMatrix().matrix}>
										{(row) => (
											<div class="grid grid-cols-[32px_repeat(12,minmax(0,22px))] gap-3 mb-3">
												<div class="self-center font-mono text-12 text-ink-2">
													{row.y}
												</div>
												<For each={row.months}>
													{(p, mi) => {
														const k = () => `${row.y}.${mi()}`;
														const lit = () => p && matchSelected(p);
														return (
															<div
																class={clsx(
																	"aspect-square max-h-[22px] rounded-sm cursor-pointer transition-all duration-base",
																	!p
																		? "bg-rule"
																		: lit()
																			? "bg-sprout-400"
																			: "bg-sprout-100",
																	hoverCell() === k() &&
																		"scale-120 shadow-[0_3px_8px_rgb(0_0_0/0.12)]",
																)}
																onmouseenter={() => {
																	if (p) {
																		setHoverCell(k());
																		setHoverPost(p);
																	}
																}}
																onmouseleave={() => {
																	setHoverCell(null);
																	setHoverPost(null);
																}}
															/>
														);
													}}
												</For>
											</div>
										)}
									</For>
									<div class="flex items-center gap-2.5 mt-2 font-mono text-12 text-ink-3">
										<span>less</span>
										<For
											each={[
												"bg-rule",
												"bg-sprout-100",
												"bg-sprout-300",
												"bg-sprout-400",
												"bg-sprout-600",
											]}
										>
											{(c) => <div class={`size-[11px] rounded-2px ${c}`} />}
										</For>
										<span>more</span>
										<Show when={hoverCell()}>
											{(cell) => {
												const [ri, mi] = cell().split(".").map(Number);
												const row = heatmapMatrix().matrix.find(
													(r) => r.y === heatmapMatrix().years[ri!],
												);
												const p = row?.months[mi!];
												return p ? (
													<span class="ml-auto text-ink-2">
														<span class="text-ink">
															{p.date.getFullYear()}/{md(p.date)}
														</span>{" "}
														· {p.title}
													</span>
												) : null;
											}}
										</Show>
									</div>
									{/* Hover preview card */}
									<Show when={hoverPost()}>
										{(post) => (
											<div class="absolute bottom-2 right-0 z-10 w-60 px-3 py-2.5 bg-surface border border-rule rounded-md shadow-pop pointer-events-none">
												<div class="mb-1 font-serif text-15 leading-[1.4] text-ink">
													{post().title}
												</div>
												<div class="mb-1 font-mono text-12 text-ink-3">
													{post().date.getFullYear()}/{md(post().date)}
													{post().categories?.at(0) && (
														<span class="text-sprout-600 ml-1.5">
															· {post().categories!.at(0)}
														</span>
													)}
												</div>
												<Show when={post().description}>
													<div class="line-clamp-2 text-12 leading-[1.4] text-ink-2">
														{post().description}
													</div>
												</Show>
											</div>
										)}
									</Show>
								</div>

								{/* Filtered article list */}
								<div class="flex-1 overflow-y-auto py-3 min-h-0 scrollbar-none">
									<div class="mb-1.5 font-mono text-12 text-ink-3 tracking-[0.2em]">
										{selected()
											? `${mode() === "cat" ? "CATEGORY" : "TAG"} · ${selected()!.toUpperCase()} · ${filteredPosts().length}`
											: `ALL · ${rawData()!.posts.length}`}
									</div>
									<For each={articleRows()}>
										{(row, i) => (
											<>
												<Show when={row.yearChanged}>
													<div
														class={clsx(
															"mb-0.5 font-normal text-17 text-ink",
															i() === 0 ? "mt-1" : "mt-[18px]",
														)}
													>
														{row.post.date.getFullYear()}
													</div>
												</Show>
												<Show when={row.seasonChanged}>
													<SeasonMark
														date={row.post.date}
														yearChanged={row.yearChanged}
													/>
												</Show>
												<div class="grid grid-cols-[50px_1fr_auto] items-baseline gap-3.5 -mx-1.5 px-1.5 py-1 rounded-sm cursor-pointer transition-colors duration-fast">
													<div class="font-mono text-12 text-ink-3 tabular-nums">
														{md(row.post.date)}
													</div>
													<div class="text-15 leading-[1.5]">
														<A
															href={`/${row.post._meta.path}`}
															class="no-underline text-ink group"
														>
															{row.post.title}
															<span class="block max-w-0 group-hover:max-w-full transition-all duration-base h-px bg-sprout-500" />
														</A>
													</div>
													<div class="font-serif italic text-12 text-ink-3">
														{row.post.categories?.at(0) ?? ""}
													</div>
												</div>
											</>
										)}
									</For>
									<Show when={filteredPosts().length === 0}>
										<div class="py-10 text-center font-mono text-12 text-ink-3">
											no entries
										</div>
									</Show>
								</div>
							</div>

							{/* Divider */}
							<div class="bg-rule" />

							{/* RIGHT: tag/category rail */}
							<aside class="flex flex-col min-h-0">
								<div class="px-6 pb-2.5 border-b border-rule">
									<div class="font-mono text-12 text-ink-3 tracking-[0.2em]">
										{mode() === "cat" ? "CATEGORIES" : "TAGS"} ·{" "}
										{counts().length}
									</div>
									<Show when={selected()}>
										<div
											class="mt-1 font-mono text-12 text-cerise-500 cursor-pointer"
											onClick={() => setSelected(null)}
										>
											× clear
										</div>
									</Show>
								</div>
								<div class="flex-1 overflow-y-auto py-2.5 px-4 min-h-0 scrollbar-none">
									<div class="flex flex-col gap-px">
										<For each={counts()}>
											{(item) => {
												const active = () => selected() === item.name;
												return (
													<button
														class={clsx(
															"flex justify-between items-baseline px-2 py-1.25 text-15 text-left border-none rounded-sm cursor-pointer transition-all duration-fast",
															mode() === "cat"
																? "font-serif italic tracking-[0.02em]"
																: "font-sans",
															active()
																? "bg-sprout-100 text-sprout-700"
																: "bg-transparent text-ink-2 hover:bg-sprout-100/35",
														)}
														onClick={() =>
															setSelected(active() ? null : item.name)
														}
													>
														<span>{item.name}</span>
														<span class="font-mono text-12 text-ink-3">
															{item.count}
														</span>
													</button>
												);
											}}
										</For>
									</div>
								</div>
							</aside>
						</div>

						{/* Mobile: single-column layout */}
						<div class="md:hidden flex flex-col flex-1 min-h-0 overflow-hidden">
							<div class="px-4.5 pb-2.5 overflow-x-auto whitespace-nowrap scrollbar-none shrink-0">
								<div class="inline-flex gap-1.5">
									<For each={counts()}>
										{(item) => {
											const active = () => selected() === item.name;
											return (
												<button
													class={clsx(
														"inline-flex items-baseline gap-1.25 px-2.5 py-1 text-13 border rounded-full cursor-pointer",
														mode() === "cat" ? "font-serif" : "font-sans",
														mode() === "cat" && active() && "italic",
														active()
															? "bg-sprout-100 text-sprout-700 border-sprout-300"
															: "bg-surface text-ink-2 border-rule",
													)}
													onClick={() =>
														setSelected(active() ? null : item.name)
													}
												>
													{item.name}
													<span class="font-mono text-12 text-ink-3">
														{item.count}
													</span>
												</button>
											);
										}}
									</For>
								</div>
							</div>

							<div class="h-px bg-rule mx-4.5" />

							<div class="flex-1 overflow-y-auto px-5 py-2.5 min-h-0">
								<div class="mb-1.5 font-mono text-12 text-ink-3 tracking-[0.15em]">
									{selected()
										? `${selected()!.toUpperCase()} · ${filteredPosts().length} ENTRIES`
										: `ALL · ${filteredPosts().length} ENTRIES`}
								</div>
								<For each={articleRows()}>
									{(row, i) => (
										<>
											<Show when={row.yearChanged}>
												<div
													class={clsx(
														"mb-0.5 text-17 text-ink",
														i() === 0 ? "mt-1" : "mt-4",
													)}
												>
													{row.post.date.getFullYear()}
												</div>
											</Show>
											<Show when={row.seasonChanged}>
												<SeasonMark
													date={row.post.date}
													yearChanged={row.yearChanged}
												/>
											</Show>
											<div class="grid grid-cols-[36px_1fr] items-baseline gap-2.5 py-1.25">
												<div class="font-mono text-12 text-ink-3 tabular-nums">
													{md(row.post.date)}
												</div>
												<A
													href={`/${row.post._meta.path}`}
													class="no-underline text-15 leading-[1.45] text-ink"
												>
													{row.post.title}
												</A>
											</div>
										</>
									)}
								</For>
							</div>
						</div>
					</div>
				)}
			</Show>
		</Suspense>
	);
}
