import { onCleanup, Show, type Component } from "solid-js";
import { createSignal, onMount } from "solid-js";
import ky from "ky";
import { twMerge } from "tailwind-merge";
const OnlineIndicator: Component = () => {
	const [isOnline, setIsOnline] = createSignal(false);

	const fetchOnlineStatus = async () => {
		try {
			const response = await ky.get(`/api/online`).json<boolean>();
			setIsOnline(response);
		} catch (error) {
			console.error("Failed to fetch user status:", error);
			setIsOnline(false);
		}
	};
	onMount(() => {
		fetchOnlineStatus();

		const interval = setInterval(fetchOnlineStatus, 5000);

		onCleanup(() => clearInterval(interval));
	});

	return (
		<>
			<Show when={isOnline()}>
				<div class="absolute top-1.5 right-1.5 w-6 h-6 md:-top-2 md:-right-2 z-20 bg-sprout-200 rounded-full animate-ping pointer-events-none" />
			</Show>

			<a
				class={twMerge(
					`group absolute ring-2 z-10 ring-sprout-50 top-1.5 right-1.5 w-6 h-6 md:-top-2 md:-right-2 rounded-full`,
					isOnline() ? "bg-sprout-200" : "bg-slate-300",
				)}
				href="https://nyaw.xyz/@lyo"
				target="_blank"
			>
				<span class="sr-only">misskey profile</span>
				<span
					role="tooltip"
					class="pointer-events-none absolute bottom-full left-1/2 mb-3 -translate-x-1/2 translate-y-1 whitespace-nowrap px-2 py-1 rounded-lg bg-surface border border-rule shadow-pop font-sans font-bold text-13 text-ink-2 opacity-0 transition duration-fast group-hover:(opacity-100 translate-y-0 delay-[var(--t-base)]) group-focus-visible:(opacity-100 translate-y-0)"
				>
					{isOnline() ? "在线" : "待机"}
				</span>
			</a>
		</>
	);
};

export default OnlineIndicator;
