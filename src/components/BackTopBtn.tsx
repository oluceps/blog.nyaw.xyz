import { Show, type Component } from "solid-js";
import { useWindowScrollPosition } from "@solid-primitives/scroll";
const ScrollTopBtn: Component = () => {
	const scroll = useWindowScrollPosition();
	return (
		<>
			<Show when={scroll.y > 350}>
				<button
					onclick={() => {
						window.scrollTo({ top: 0, behavior: 'smooth' });
					}}
					class="!fixed bottom-5 right-5 mb-3 size-9 xl:size-12 hidden min-[931px]:grid place-items-center rounded-md squircle bg-sprout-200/60 hover:bg-sprout-300/75 transition-colors duration-base"
				>
					<div class="i-ci-chevron-big-up" />
				</button>
			</Show>
		</>
	);
};

export default ScrollTopBtn;
