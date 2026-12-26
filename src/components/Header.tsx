import { A, useLocation, useNavigate } from "@solidjs/router";
import {
	createEffect,
	createMemo,
	createSignal,
	For,
	Show,
	type Component,
} from "solid-js";
import clsx from "clsx";
import cfg from "../constant";

const Header: Component = () => {
	const location = useLocation();
	const navigate = useNavigate();
	const onTop = createMemo(() => location.pathname === "/");
	const menu = cfg.menu;

	// Desktop nav pill tracking
	const [hoveredIdx, setHoveredIdx] = createSignal<number | null>(null);
	const [pill, setPill] = createSignal<{
		left: number;
		top: number;
		width: number;
		height: number;
	} | null>(null);
	let navRef: HTMLElement | undefined;
	const tabRefs: (HTMLButtonElement | undefined)[] = [];

	createEffect(() => {
		const idx = hoveredIdx();
		if (idx === null || !navRef) {
			setPill(null);
			return;
		}
		const el = tabRefs[idx];
		if (el && navRef) {
			const er = el.getBoundingClientRect();
			const nr = navRef.getBoundingClientRect();
			setPill({
				left: er.left - nr.left,
				top: er.top - nr.top,
				width: er.width,
				height: er.height,
			});
		}
	});

	// Mobile hamburger
	const [menuOpen, setMenuOpen] = createSignal(false);

	return (
		<header
			class={clsx(
				"flex w-full items-center justify-between z-40 px-4.5 pt-3.5 pb-2.5 md:px-9 md:pt-5.5 md:pb-3.5",
				onTop() ? "fixed top-0 pointer-events-none" : "static",
			)}
		>
			{/* Left: dot + site name */}
			<A
				href="/"
				class="group flex items-center gap-2.5 no-underline cursor-pointer pointer-events-auto"
			>
				<div class="relative size-4">
					{/* Dot hover morph (square ↔ circle) */}
					<div class="absolute inset-0 transform-gpu rounded-2px border-1.5 border-sprout-400 scale-85 transition-all duration-slow ease-out delay-[var(--t-fast)] group-hover:(rounded-full border-transparent bg-season-spring scale-100 shadow-[0_4px_10px_rgb(var(--sprout-400)/0.35)])" />
				</div>
				<span class="font-mono text-13 text-ink-3">Tabula Rasa</span>
			</A>

			{/* Desktop nav with sliding pill */}
			<nav
				ref={navRef}
				class="hidden md:flex items-center relative p-1 pointer-events-auto"
				onMouseLeave={() => setHoveredIdx(null)}
			>
				<Show when={pill()}>
					{(p) => (
						<div
							class="absolute z-0 rounded-md bg-sprout-200 opacity-85 transition-all duration-base ease-out"
							style={{
								left: `${p().left}px`,
								top: `${p().top}px`,
								width: `${p().width}px`,
								height: `${p().height}px`,
							}}
						/>
					)}
				</Show>
				<For each={menu}>
					{(tab, idx) => (
						<button
							ref={(el) => {
								tabRefs[idx()] = el;
							}}
							class={clsx(
								"relative z-1 px-3 py-1.5 font-sans text-15 bg-transparent border-none cursor-pointer transition-colors duration-base",
								hoveredIdx() === idx() ? "text-ink" : "text-ink-3",
								tab.url === "/me" && "[&:not(:hover)]:opacity-0",
							)}
							onMouseEnter={() => setHoveredIdx(idx())}
							onClick={() =>
								tab.url.startsWith("/")
									? navigate(tab.url)
									: window.open(tab.url, "_blank")
							}
						>
							{tab.name}
						</button>
					)}
				</For>
			</nav>

			{/* Mobile hamburger */}
			<button
				class="md:hidden flex flex-col gap-1 p-1 bg-transparent border-none cursor-pointer pointer-events-auto"
				aria-label="menu"
				aria-expanded={menuOpen()}
				onClick={() => setMenuOpen((o) => !o)}
			>
				{[0, 1, 2].map((i) => (
					<span
						class={clsx(
							"w-4.5 h-[1.5px] bg-ink-2 transform-gpu transition-transform duration-base ease-out",
							menuOpen() &&
								(i === 0
									? "translate-y-[5.5px] rotate-45"
									: i === 2
										? "-translate-y-[5.5px] -rotate-45"
										: "scale-x-0"),
						)}
					/>
				))}
			</button>

			{/* Mobile drawer */}
			<Show when={menuOpen()}>
				<div class="md:hidden absolute top-[50px] right-3.5 z-10 min-w-[130px] p-1.5 bg-surface border border-rule rounded-lg shadow-pop pointer-events-auto">
					<For each={menu}>
						{(tab) => (
							<div
								class="px-3 py-2 font-sans text-15 text-ink-2 rounded cursor-pointer"
								onClick={() => {
									setMenuOpen(false);
									if (tab.url.startsWith("/")) navigate(tab.url);
									else window.open(tab.url, "_blank");
								}}
							>
								{tab.name}
							</div>
						)}
					</For>
				</div>
			</Show>
		</header>
	);
};

export default Header;
