import { useBeforeLeave, useIsRouting, useLocation } from "@solidjs/router";
import { createEffect } from "solid-js";

const trimSlashes = (path: string): string => path.replace(/^\/+|\/+$/g, "");

/** Shared name for a post's title: the home list entry and the article h1 carry it as `data-vt-name`. */
export const postTransitionName = (path: string): string =>
	`post-${trimSlashes(path).replace(/[^\w-]/g, "-")}`;

/** The page is frozen while a transition waits; past this the route just swaps in later. */
const ROUTE_TIMEOUT_MS = 1000;

/** Names `[data-vt-name]` elements that are on screen, so they morph instead of sliding in from afar. */
function nameOnScreen(names: string[], named: HTMLElement[]): void {
	for (const name of names) {
		const el = document.querySelector<HTMLElement>(`[data-vt-name="${name}"]`);
		if (!el) continue;
		const { top, bottom } = el.getBoundingClientRect();
		if (bottom < 0 || top > window.innerHeight) continue;
		el.style.viewTransitionName = name;
		named.push(el);
	}
}

/**
 * Runs client-side route changes inside document.startViewTransition, so a
 * post title on the home list and the article h1 morph into each other.
 * Without View Transitions support, with reduced motion, for back/forward
 * and for same-page (hash/query) navigations nothing changes.
 */
export function useViewTransitions(): void {
	const location = useLocation();
	const isRouting = useIsRouting();

	let waiting: (() => void)[] = [];
	createEffect(() => {
		if (isRouting()) return;
		const settled = waiting;
		waiting = [];
		for (const resolve of settled) resolve();
	});
	const routeSettled = () =>
		new Promise<void>((resolve) => {
			waiting.push(resolve);
			setTimeout(resolve, ROUTE_TIMEOUT_MS);
		});

	// Elements named by any running transition; the newest one cleans up for all.
	const named: HTMLElement[] = [];
	let latest = 0;
	// Set while re-issuing the navigation, so other leave guards are asked again and this one lets it through.
	let passThrough = false;

	useBeforeLeave((e) => {
		if (
			passThrough ||
			e.defaultPrevented ||
			typeof e.to !== "string" ||
			!document.startViewTransition ||
			matchMedia("(prefers-reduced-motion: reduce)").matches
		)
			return;
		const to = trimSlashes(e.to.split(/[?#]/)[0] ?? "");
		const from = trimSlashes(location.pathname);
		if (to === from) return;
		e.preventDefault();

		const names = [postTransitionName(to), postTransitionName(from)];
		const id = ++latest;
		nameOnScreen(names, named);
		const transition = document.startViewTransition(async () => {
			passThrough = true;
			try {
				e.retry();
			} finally {
				passThrough = false;
			}
			// No routing started: blocked by another guard, or already there.
			if (isRouting()) await routeSettled();
			nameOnScreen(names, named);
		});
		const unname = () => {
			if (id !== latest) return;
			for (const el of named.splice(0)) el.style.removeProperty("view-transition-name");
		};
		transition.finished.then(unname, unname);
		// A transition is skipped when another navigation starts first; that is expected.
		transition.ready.catch(() => {});
	});
}
