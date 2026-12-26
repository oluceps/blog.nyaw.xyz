import { createUniqueId, onCleanup, onMount, type ParentProps } from "solid-js";

const GAP = 13;
const EDGE = 8;

/**
 * Inline note: a "注" button that opens its text in a popover. The popover lives
 * in the top layer, so tables and other overflow containers can't clip it;
 * `popover="auto"` gives Esc and click-outside dismissal for free.
 */
const Comment = (props: ParentProps) => {
	const id = createUniqueId();
	let trigger!: HTMLButtonElement;
	let note!: HTMLSpanElement;

	// Above the trigger (below when there is no room), kept inside the viewport.
	const place = () => {
		const t = trigger.getBoundingClientRect();
		const n = note.getBoundingClientRect();
		const left = Math.min(
			Math.max(t.left + t.width / 2 - n.width / 2, EDGE),
			window.innerWidth - n.width - EDGE,
		);
		const above = t.top - GAP - n.height;
		note.style.left = `${left}px`;
		note.style.top = `${above >= EDGE ? above : t.bottom + GAP}px`;
		note.style.visibility = "visible";
	};
	const close = () => note.hidePopover();

	onMount(() => {
		const onToggle = (e: Event) => {
			if ((e as ToggleEvent).newState === "open") {
				place();
				window.addEventListener("scroll", close, { passive: true, once: true });
			} else {
				note.style.removeProperty("visibility");
				window.removeEventListener("scroll", close);
			}
		};
		note.addEventListener("toggle", onToggle);
		onCleanup(() => {
			note.removeEventListener("toggle", onToggle);
			window.removeEventListener("scroll", close);
		});
	});

	return (
		<>
			<button
				ref={trigger}
				type="button"
				popovertarget={id}
				class="-translate-y-1/8 inline-flex items-center justify-center size-4.5 rounded-full bg-[#DA9F6D] font-extrabold text-12 leading-none text-white cursor-pointer"
			>
				注
				<span class="sr-only">comment</span>
			</button>
			<span
				ref={note}
				id={id}
				popover="auto"
				class="fixed inset-auto m-0 invisible w-max max-w-[min(20rem,calc(100vw-16px))] px-2.5 py-1.5 rounded-md bg-surface border border-rule shadow-pop font-normal text-15 leading-[1.6] text-ink-2"
			>
				{props.children}
			</span>
		</>
	);
};

export default Comment;
