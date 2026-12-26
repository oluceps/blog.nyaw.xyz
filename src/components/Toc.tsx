import {
	type Component,
	Index,
	Show,
	createEffect,
	onCleanup,
	createSignal,
	createMemo,
	onMount,
	type ResolvedChildren,
} from "solid-js";
import { useLocation } from "@solidjs/router";
import { usePageState } from "./PageState";
import clsx from "clsx";

/**
 * A heading is "passed" once it is above the top 30% of the viewport; the
 * huge top margin keeps passed headings intersecting, so even a jump that
 * skips the band (End key, scrollbar drag) flips their state.
 */
const PASSED_MARGIN = "1000000px 0px -70% 0px";

/** Article headings; a footnotes section shown as margin notes (post.css) is left out. */
const HEADINGS = ":is(main h2, main h3, main h4):not([data-sidenotes] *)";

export const TableOfContents: Component<{
	children: ResolvedChildren;
	/** Show the "Reading x% · ~n min left" block. */
	showProgress?: boolean;
	readingTime?: number;
}> = (props) => {
	const location = useLocation();
	const [currentSection, setCurrentSection] = createSignal("");
	const [progress, setProgress] = createSignal(0);
	const { setPageSections, pageSections } = usePageState();

	let observer: IntersectionObserver | undefined;
	onCleanup(() => observer?.disconnect());

	function observeHeadings(headings: Element[]) {
		observer?.disconnect();
		const passed = new Map<Element, boolean>();
		observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) passed.set(entry.target, entry.isIntersecting);
				const current = headings.findLast((h) => passed.get(h))?.id ?? "";
				if (current === currentSection()) return;
				setCurrentSection(current);
			},
			{ rootMargin: PASSED_MARGIN },
		);
		for (const heading of headings) observer.observe(heading);
	}

	onMount(() => {
		if (!props.showProgress) return;
		let frame = 0;
		const measure = () => {
			frame = 0;
			const max = document.documentElement.scrollHeight - window.innerHeight;
			setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0);
		};
		const onScroll = () => {
			frame ||= requestAnimationFrame(measure);
		};
		measure();
		window.addEventListener("scroll", onScroll, { passive: true });
		onCleanup(() => {
			window.removeEventListener("scroll", onScroll);
			cancelAnimationFrame(frame);
		});
	});

	function getHeaders(children: ResolvedChildren) {
		if (children) {
			if (!Array.isArray(children)) return;
			const firstElement = children.find(
				(child) => child instanceof HTMLElement,
			) as HTMLElement | null;
			if (firstElement && !firstElement.isConnected) return;
		}

		const headings = document.querySelectorAll(HEADINGS);
		const sections: any = [];

		if (headings) {
			headings.forEach((heading) => {
				switch (heading.tagName) {
					case "H2":
						sections.push({
							text: heading.textContent,
							id: heading.id,
							level: 1,
							children: [],
						});
						break;
					case "H3":
						sections[sections.length - 1]?.children.push({
							text: heading.textContent,
							id: heading.id,
							level: 2,
							children: [],
						});
						break;
					case "H4": {
						const parent = sections[sections.length - 1];
						const lastChild = parent?.children[parent.children.length - 1];
						lastChild?.children.push({
							text: heading.textContent,
							id: heading.id,
							level: 3,
						});
						break;
					}
				}
			});
		}

		setPageSections({
			path: location.pathname,
			sections: sections,
		});
		observeHeadings([...headings]);
	}

	createEffect(() => getHeaders(props.children));

	onMount(() => {
		document.addEventListener("layout-mounted", () =>
			getHeaders(props.children),
		);
	});

	const flatSections = createMemo(() => {
		const flat: { id: string; text: string | undefined; level: number }[] = [];
		for (const section of pageSections.sections) {
			if (section.id) {
				flat.push({ id: section.id, text: section.text, level: 1 });
			}
			for (const child of section.children) {
				flat.push({ id: child.id, text: child.text, level: 2 });
				if (child.children) {
					for (const sub of child.children) {
						flat.push({ id: sub.id, text: sub.text, level: 3 });
					}
				}
			}
		}
		return flat;
	});

	return (
		<div>
			<div class="mb-3.5 font-mono text-12 text-ink-3 uppercase tracking-[0.2em]">
				On this page
			</div>
			<ol class="flex flex-col gap-1.5 m-0 p-0 list-none">
				<Index each={flatSections()}>
					{(section) => {
						const isActive = () => currentSection() === section().id;
						return (
							<li
								class={clsx(
									"-ml-2 border-l-2 text-13 leading-[1.5] cursor-pointer transition-colors duration-base",
									section().level === 2
										? "pl-5.5"
										: section().level === 3
											? "pl-7.5"
											: "pl-2",
									isActive()
										? "border-accent text-ink"
										: "border-transparent text-ink-3",
								)}
								onClick={() => {
									const el = document.getElementById(section().id);
									if (el) el.scrollIntoView({ behavior: "smooth" });
								}}
							>
								{section().text}
							</li>
						);
					}}
				</Index>
			</ol>

			<Show when={props.showProgress}>
				<div class="flex flex-col gap-1.5 mt-9 pt-3.5 border-t border-rule">
					<div class="font-mono text-12 text-ink-3 uppercase tracking-[0.15em]">
						Reading
					</div>
					<div class="font-mono text-12 text-ink-2">
						{Math.round(progress() * 100)}%
						<Show when={props.readingTime}>
							{(time) => {
								const remaining = () => Math.max(1, Math.ceil(time() * (1 - progress())));
								return <span> · ~{remaining()} min left</span>;
							}}
						</Show>
					</div>
				</div>
			</Show>
		</div>
	);
};
