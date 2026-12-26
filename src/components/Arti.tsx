import { A, createAsync } from "@solidjs/router";
import { type Component, type JSX, Index, Show, Suspense } from "solid-js";
import { isServer } from "solid-js/web";
import clsx from "clsx";
import { postTransitionName } from "~/lib/view-transitions";
import { useTaxoJumpState, useTaxoTypeState } from "./PageState";
import Spinner from "./Spinner";
import { allPosts, allAppRoutes, allAppMdxes } from "content-collections";

export const allContent = [
	...(allPosts || []),
	...(allAppMdxes || []),
	...(allAppRoutes || []),
];
export const contentMap = new Map(allContent.map((d) => [d._meta.path, d]));
import { Bi } from "./Taxo";

export const preprocessed = Promise.all(allContent).then((res) =>
	res
		.filter((i) => i !== null && !i.draft)
		.toSorted((a, b) => (b.date.getTime() > a.date.getTime() ? 1 : -1)),
);

type UnwrapPromise<T> = T extends Promise<infer U> ? U : T;

export type MateriaType = UnwrapPromise<typeof preprocessed>;

export const seasonNames = ["春", "夏", "秋", "冬"] as const;
export const seasonColors: Record<string, string> = {
	春: "bg-season-spring",
	夏: "bg-season-summer",
	秋: "bg-season-autumn",
	冬: "bg-season-winter",
};

const solarTerms = {
	立春: { month: 2, day: 4 },
	立夏: { month: 5, day: 6 },
	立秋: { month: 8, day: 8 },
	立冬: { month: 11, day: 7 },
};

const termNames = Object.keys(solarTerms);

/** Solar terms bounding a season, e.g. 2 (秋) → "立秋 – 立冬". */
export const seasonRange = (season: number): string =>
	`${termNames[season]} – ${termNames[(season + 1) % termNames.length]}`;

export function getSeason(date: Date): number {
	const year = date.getFullYear();
	const { 立春: lichun, 立夏: lixia, 立秋: liqiu, 立冬: lidong } = solarTerms;
	const lichunDate = new Date(year, lichun.month - 1, lichun.day);
	const lixiaDate = new Date(year, lixia.month - 1, lixia.day);
	const liqiuDate = new Date(year, liqiu.month - 1, liqiu.day);
	const lidongDate = new Date(year, lidong.month - 1, lidong.day);
	if (date >= lichunDate && date < lixiaDate) return 0;
	if (date >= lixiaDate && date < liqiuDate) return 1;
	if (date >= liqiuDate && date < lidongDate) return 2;
	return 3;
}

/** Rows that rise in on the first visit of the list; the rest just appear. */
const ENTER_ROWS = 10;
let listEntered = false;

const minutesOf = (post: MateriaType[number]): number | undefined =>
	"minutes" in post && typeof post.minutes === "number" ? post.minutes : undefined;

export const Arti: Component = () => {
	// Server HTML always carries the entrance; the client only on its first render.
	const enter = isServer || !listEntered;
	listEntered = true;
	const enterStyle = (idx: number): JSX.CSSProperties | undefined =>
		enter && idx < ENTER_ROWS ? { "--i": String(idx) } : undefined;

	const ctx = createAsync(
		async () => {
			return await preprocessed;
		},
		{ deferStream: true },
	);

	const { setTaxoJump } = useTaxoJumpState();
	const { setTaxoType } = useTaxoTypeState();

	return (
		<Suspense fallback={<Spinner />}>
			<Show when={ctx()}>
				{(data) => {
					const dataArray = Array.from(data());
					return (
						<div
							class={clsx(
								"w-full md:w-1/2 mx-auto pt-2 md:pt-6 px-0 md:px-6 pb-12",
								enter && "arti-enter",
							)}
						>
							<Index each={dataArray}>
								{(attr, idx) => {
									const prevArti = dataArray[idx - 1];
									const prevYear = prevArti?.date.getFullYear();
									const prevSeason = prevArti
										? getSeason(prevArti.date)
										: undefined;
									const season = getSeason(attr().date);
									const seasonName = seasonNames[season]!;
									const yearChanged = prevYear !== attr().date.getFullYear();
									const seasonChanged =
										yearChanged ||
										(prevSeason !== undefined && prevSeason !== season);

									return (
										<>
											<Show when={yearChanged}>
												<div
													class="mt-[22px] first:mt-0 mb-0.5 font-sans font-normal text-22 text-ink tracking-wide"
													style={enterStyle(idx)}
												>
													{attr().date.getFullYear()}
												</div>
											</Show>
											<Show when={seasonChanged}>
												<div
													class={clsx(
														"group/season inline-flex items-center gap-1.5 font-mono text-12 text-ink-3",
														yearChanged ? "mt-0.5 mb-1" : "mt-2.5 mb-0.5",
													)}
													style={enterStyle(idx)}
												>
													<span
														class={`w-1.5 h-1.5 rounded-full ${seasonColors[seasonName]}`}
													/>
													{seasonName}
													<span class="ml-1 opacity-0 -translate-x-1 transition duration-base group-hover/season:opacity-100 group-hover/season:translate-x-0">
														{seasonRange(season)}
													</span>
												</div>
											</Show>
											<div
												class="group relative top-0 hover:-top-1.5 focus-within:-top-1.5 hover:z-10 focus-within:z-10 after:absolute after:inset-x-0 after:top-full after:h-1.5 after:content-[''] grid grid-cols-[40px_1fr_auto] items-baseline gap-3 -mx-2 px-2 pt-5 pb-3 md:pt-2.5 md:pb-1.5 rounded-sm cursor-pointer transition-[top] duration-base"
												style={enterStyle(idx)}
											>
												<div class="font-mono text-12 text-ink-3 tabular-nums">
													{attr().date.toLocaleDateString("en-US", {
														month: "2-digit",
														day: "2-digit",
													})}
												</div>
												<div class="relative min-w-0 text-15 leading-[1.55]">
													<A
														href={`/${attr()._meta.path}`}
														class="article-title-link no-underline text-ink block"
													>
														<span
															class="w-fit line-clamp-2 break-words leading-snug"
															data-vt-name={postTransitionName(attr()._meta.path)}
														>
															{attr().title}
														</span>
													</A>
													<Show when={attr().description || minutesOf(attr())}>
														{/*
														 * Hover/focus disclosure: one line of description and reading time, set
														 * into the blank band between this title and the next. The row lifts by
														 * 6px (top, no layout) to make room, so nothing below moves. Clicking it
														 * opens the post too; the title link stays the one tab stop.
														 */}
														<A
															href={`/${attr()._meta.path}`}
															tabindex="-1"
															class="article-desc-link absolute top-full inset-x-0 mt-[2px] flex items-baseline gap-1 text-13 leading-4 text-ink-3 no-underline opacity-0 -translate-y-1 pointer-events-none transition duration-base group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:translate-y-0 group-focus-within:pointer-events-auto"
														>
															<Show when={attr().description}>
																<span class="min-w-0 truncate">{attr().description}</span>
															</Show>
															<Show when={minutesOf(attr())}>
																{(minutes) => (
																	<span class="shrink-0 font-mono text-12 leading-4 whitespace-nowrap">
																		{attr().description ? "· " : ""}约 {minutes()} 分钟
																	</span>
																)}
															</Show>
														</A>
													</Show>
												</div>
												<Show when={attr().categories?.at(0)?.trim()} keyed>
													{(category) => (
														<A
															href="/taxonomy"
															class="no-underline px-1.5 py-px rounded-[3px] font-serif italic text-12 text-ink-3 tracking-[0.02em] transition-colors duration-base hover:bg-accent-soft"
															onClick={() => {
																setTaxoJump({ id: category });
																setTaxoType({ type: Bi.cat });
															}}
														>
															{category}
														</A>
													)}
												</Show>
											</div>
										</>
									);
								}}
							</Index>
						</div>
					);
				}}
			</Show>
		</Suspense>
	);
};
