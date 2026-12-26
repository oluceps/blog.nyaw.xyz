import { Link, Meta, Title } from "@solidjs/meta";
import {
	Show,
	type ParentComponent,
	children,
	Suspense,
	For,
	createMemo,
	createUniqueId,
} from "solid-js";
import cfg from "../constant";
import { A, useLocation } from "@solidjs/router";
import { TableOfContents } from "./Toc";
import Spinner from "./Spinner";
import { useTaxoTypeState } from "./PageState";
import { Bi } from "./Taxo";
import { contentMap } from "./Arti";
import clsx from "clsx";
import { postTransitionName } from "~/lib/view-transitions";

function formatDate(date: Date | undefined) {
	if (date === undefined) return "";
	const year = date.getFullYear();
	const month = (date.getMonth() + 1).toString().padStart(2, "0");
	const day = date.getDate().toString().padStart(2, "0");
	return `${year}.${month}.${day}`;
}

/** Same breakpoint as the margin notes in post.css. */
const SIDENOTES_WIDE = "(min-width: 1200px)";

let sidenoteHighlight: Animation | undefined;

function highlightSidenote(note: Element) {
	sidenoteHighlight?.cancel();
	note.scrollIntoView({ block: "nearest", inline: "nearest" });

	const highlight = {
		backgroundColor: "var(--accent-soft)",
		boxShadow: "0 0 0 5px var(--accent-soft)",
		color: "var(--ink-1)",
	};
	const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
	sidenoteHighlight = note.animate(
		reduced ? [highlight, highlight] : [{ ...highlight, offset: 0.06 }, { ...highlight, offset: 0.38 }],
		reduced ? 1000 : 1600,
	);
	sidenoteHighlight.onfinish = () => { sidenoteHighlight = undefined; };
}

/** Footnote refs open their note inline on narrow screens; wide screens show it in the margin. */
function toggleSidenote(e: MouseEvent) {
	const ref = (e.target as Element).closest("a[data-footnote-ref]");
	const note = ref?.parentElement?.nextElementSibling;
	if (!note?.classList.contains("sidenote")) return;
	e.preventDefault();
	if (matchMedia(SIDENOTES_WIDE).matches) return highlightSidenote(note);
	ref!.setAttribute("aria-expanded", String(note.classList.toggle("is-open")));
}

const Page: ParentComponent<{ isError?: false; article?: any }> = (props) => {
	const resolved = children(() => props.children);
	const location = useLocation();
	const tocSheetId = createUniqueId();

	const article = createMemo(() => {
		if (props.article) return props.article;
		let path = location.pathname.slice(1);
		if (path.endsWith("/")) path = path.slice(0, -1);
		return contentMap.get(path);
	});

	const currentUrl = () => {
		const path = location.pathname.endsWith("/")
			? location.pathname.slice(0, -1)
			: location.pathname;
		return `${cfg.base_url}${path}`;
	};
	const { setTaxoType } = useTaxoTypeState();

	return (
		<Suspense fallback={<Spinner />}>
			<Show when={article()} fallback={resolved()}>
				{(articleData) => {
					// Accessor: the same Page instance is reused when moving between posts.
					const date = () => new Date(articleData().date);
					return (
						<>
							<Title>{`${articleData().title} - ${cfg.title}`}</Title>
							<Link rel="canonical" href={currentUrl()} />
							<Meta property="og:type" content="article" />
							<Meta property="og:url" content={currentUrl()} />
							<Meta
								name="description"
								content={articleData().description || cfg.description}
							/>
							<Meta
								property="og:title"
								content={`${articleData().title} - ${cfg.title}`}
							/>
							<Meta
								property="og:description"
								content={articleData().description || cfg.description}
							/>
							<Meta name="keywords" content={articleData().tags?.join(",")} />
							<Meta name="twitter:card" content="summary_large_image" />
							<Meta
								name="twitter:title"
								content={`${articleData().title} - ${cfg.title}`}
							/>
							<Meta
								name="twitter:description"
								content={articleData().description || cfg.description}
							/>
							<Meta
								name="twitter:image"
								content={
									cfg.base_url +
									"/og/" +
									articleData()._meta.path.replace(/\//g, "-") +
									".png"
								}
							/>
							<Meta
								property="og:image"
								content={
									cfg.base_url +
									"/og/" +
									articleData()._meta.path.replace(/\//g, "-") +
									".png"
								}
							/>
							<Meta
								property="article:published_time"
								content={formatDate(date()).replace(/\./g, "-")}
							/>
							<script
								type="application/ld+json"
								innerHTML={JSON.stringify({
									"@context": "https://schema.org",
									"@type": "BlogPosting",
									headline: articleData().title,
									description: articleData().description || cfg.description,
									url: currentUrl(),
									image:
										cfg.base_url +
										"/og/" +
										articleData()._meta.path.replace(/\//g, "-") +
										".png",
									datePublished: formatDate(date()).replace(/\./g, "-"),
									author: { "@type": "Person", name: cfg.author },
									publisher: { "@type": "Person", name: cfg.author },
									keywords: articleData().tags?.join(","),
								})}
							/>

							{/* Keep the font with its article so SSR retries cannot leave duplicate head tags. */}
							<Show when={articleData().serif} keyed>
								{(url) => (
									<>
										<link rel="preload" as="font" type="font/woff2" crossorigin="anonymous" href={url} />
										<style>{`@font-face{font-family:GenRyuMin;src:url(${url}) format(woff2);font-display:swap}`}</style>
									</>
								)}
							</Show>

							{/* Reading progress bar, scroll-driven in CSS (style.css) */}
							<div class="read-progress" aria-hidden="true">
								<span />
							</div>

							<div class={clsx("post", articleData().toc && "post--toc")}>
								{/* TOC rail (≥900px) — sticky inside the stretching grid cell */}
								<Show when={articleData().toc}>
									<aside class="post-toc">
										<div class="sticky top-[110px] z-10 max-h-[calc(100vh-200px)] overflow-y-auto">
											<TableOfContents
												children={resolved()}
												showProgress
												readingTime={articleData().minutes}
											/>
										</div>
									</aside>
								</Show>

								<div class="post-main">
									{/* Narrow screens: back + toc toggle */}
									<div class="post-subbar">
										<a
											href="/"
											onClick={(e) => {
												if (window.history.length > 1) {
													e.preventDefault();
													window.history.back();
												}
											}}
											class="font-mono text-12 text-ink-3 no-underline"
										>
											← 返回
										</a>
										<Show when={articleData().toc}>
											<button
												popovertarget={tocSheetId}
												class="px-2 py-[3px] font-mono text-12 text-ink-2 bg-transparent border border-rule rounded cursor-pointer"
											>
												≡ toc
											</button>
										</Show>
									</div>

									{/* ToC bottom sheet (narrow screens); picking a section closes it */}
									<Show when={articleData().toc}>
										<div
											id={tocSheetId}
											popover="auto"
											class="toc-sheet"
											onClick={(e) => {
												if ((e.target as Element).closest("li")) e.currentTarget.hidePopover();
											}}
										>
											<div class="mx-auto mb-3 h-1 w-9 rounded-full bg-rule" />
											<TableOfContents
												children={resolved()}
											/>
										</div>
									</Show>

									<div class="post-head">
										<div class="flex items-center font-mono text-12 text-ink-3 tracking-[0.15em]">
											<span class="post-crumb-archive">
												<A
													href="/"
													class="no-underline text-ink-3 hover:text-sprout-600 transition-colors uppercase"
												>
													Archive
												</A>
												<div class="i-ri:arrow-right-s-line mx-1.5 text-12" />
											</span>
											<A
												href="/taxonomy"
												class="no-underline text-ink-3 hover:text-sprout-600 transition-colors uppercase"
												onClick={() => {
													const cat = articleData().categories?.at(0);
													if (cat) setTaxoType({ type: Bi.cat, extra: cat });
												}}
											>
												{articleData().categories?.at(0) ?? "Uncategorized"}
											</A>
											<span class="mx-2">·</span>
											{formatDate(date())}
										</div>
										<h1
											class="post-title w-fit font-serif-cjk"
											data-vt-name={postTransitionName(articleData()._meta.path)}
										>
											{articleData().title}
											<Show when={articleData().draft}>
												<span class="font-mono text-13 text-ink-3"> [draft]</span>
											</Show>
										</h1>
										<div class="post-desc text-15 leading-[1.6] text-ink-3">
											{articleData().description}
										</div>
										<Show when={articleData().chars}>
											{(chars) => (
												<details class="group/meta -mt-2 mb-8 font-mono text-12 text-ink-3">
													<summary class="inline-flex items-center gap-1 cursor-pointer select-none list-none transition-colors hover:text-ink-2 [&::-webkit-details-marker]:hidden">
														{chars().toLocaleString("en-US")} 字 · 约 {articleData().minutes} 分钟
														<Show when={articleData().updated}>
															{(updated) => <> · 更新于 {updated()}</>}
														</Show>
														<span class="i-ci:chevron-down text-13 transition-transform duration-base group-open/meta:rotate-180" />
													</summary>
													<dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 mt-2 mb-0">
														<dt>发布</dt>
														<dd class="m-0">{formatDate(date())}</dd>
														<Show when={articleData().updated}>
															{(updated) => (
																<>
																	<dt>更新</dt>
																	<dd class="m-0">{updated()}</dd>
																</>
															)}
														</Show>
														<dt>签名</dt>
														<dd class="m-0">
															minisign{" "}
															<a href="/api/minisign" rel="external" class="text-ink-2 hover:text-sprout-600">
																公钥
															</a>
															{" · "}
															<A href="/verify" class="text-ink-2 hover:text-sprout-600">
																在线验证
															</A>
														</dd>
													</dl>
												</details>
											)}
										</Show>
										<Show when={articleData().draft}>
											<div class="mb-6 font-mono text-12 text-ink-3">
												恭喜你发现我的🌿稿一篇呀 🎉~
											</div>
										</Show>
									</div>

									<article
										class="prose font-sans text-17 max-w-none break-words"
										on:click={toggleSidenote}
									>
										{resolved()}
									</article>

									{/* Tags footer */}
									<div class="flex items-center justify-between mt-14 pt-[18px] border-t border-rule">
										<div class="flex flex-wrap gap-1.5">
											<For each={articleData().tags}>
												{(tag) => (
													<A
														href="/taxonomy"
														class="font-mono text-12 text-ink-3 no-underline hover:text-sprout-600 transition-colors"
														onClick={() =>
															setTaxoType({ type: Bi.tag, extra: tag })
														}
													>
														#{tag}
													</A>
												)}
											</For>
										</div>
									</div>
								</div>
							</div>
						</>
					);
				}}
			</Show>
		</Suspense>
	);
};
export default Page;
