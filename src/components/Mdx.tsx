import {
	Match,
	Show,
	Switch,
	children,
	createSignal,
	createUniqueId,
	onMount,
	splitProps,
	type ParentProps,
} from "solid-js";
import { A } from "@solidjs/router";
import { QuickLinks, type QuickLinksProps } from "../ingredients/QuickLink";
import { Emph, type EmphProps } from "../ingredients/Emph";
import cfg from "../constant";
import Reveal from "~/ingredients/RandReveal";
import { twMerge } from "tailwind-merge";
import Comment from "~/ingredients/Comment";

const cstomLink = (props: ParentProps & { href: string }) => {
	const [, rest] = splitProps(props, ["children"]);
	const resolved = children(() => props.children);

	const [childRef, setChildRef] = createSignal<HTMLDivElement>();
	const [inlineAClass, setInlineAClass] = createSignal(
		props.href.startsWith("#") ? "anchor no-underline" : ""
	);

	onMount(() => {
		if (childRef && childRef()?.parentElement) {
			if (childRef()!.parentElement?.tagName.startsWith("H")) {
				setInlineAClass(`anchor no-underline`);
			} else {
				setInlineAClass(`anchor decoration-dotted underline-offset-4`);
			}
		}
	});

	if (props.href.startsWith("#")) {

		return (
			<A ref={setChildRef} class={inlineAClass()} {...rest} noScroll={true}>
				{resolved()}
			</A>
		);
	}

	return (
		<A
			class="underline-offset-4 decoration-2 hover:underline-offset-2 transition-all inline items-center space-x-px group [overflow-wrap:anywhere] pr-0.5 font-normal"
			target="_blank"
			rel="noopener"
			{...rest}
		>
			<span>{resolved()}</span>
		</A>
	);
};

const imgContent = (
	props: ParentProps & {
		class: string;
		src: string;
		alt: string;
		title: string;
		ref: (el: HTMLVideoElement) => void | undefined;
	},
) => (
	<Switch
		fallback={
			<img
				class={`w-full ${props.class}`}
				src={props.src}
				alt={props.alt}
				loading="lazy"
			/>
		}
	>
		<Match when={!props.src.startsWith("http")}>
			<img
				class={`w-full ${props.class}`}
				src={cfg.obj_store + "/" + props.src}
				alt={props.alt}
				loading="lazy"
			/>
		</Match>

		<Match when={props.src.endsWith(".webm")}>
			<video
				ref={props.ref}
				src={props.src}
				class={`w-full squircle rounded-md ${props.class}`}
				controls={props.title === "controls"}
				muted={props.title !== "controls"}
				autoplay={props.title !== "controls"}
				loop={props.title !== "controls"}
				preload="metadata"
				playsinline
			>
				<source src={props.src} type="video/webm" />
			</video>
		</Match>
	</Switch>
);

/** Code blocks longer than this start folded (keep in sync with max-h-[calc(25lh+...)] below). */
const FOLD_LINES = 25;

const components = {
	p: (props: ParentProps) => <p {...props} class="font-sans text-17 leading-[1.8]">{props.children}</p>,
	nav: (props: ParentProps) => <nav {...props}>{props.children}</nav>,
	TesterComponent: () => (
		<p>
			Remove This Now!!! If you see this it means that markdown custom
			components does work
		</p>
	),
	hr: (props: ParentProps) => {
		return <hr {...props} class="bg-sprout-100 rounded-xl h-0.5 w-full" />;
	},
	pre: (props: ParentProps & { class?: string; className?: string; "data-lines"?: number | string }) => {
		const [local, rest] = splitProps(props, ["class", "className", "children", "data-lines"]);
		const lines = Number(local["data-lines"] ?? 0);
		const foldable = lines > FOLD_LINES;
		const foldId = createUniqueId();
		const [codeBlockRef, setCodeBlockRef] = createSignal<
			HTMLDivElement | undefined
		>();
		const [copied, setCopied] = createSignal(false);
		const copyToClipboard = () => {
			if (codeBlockRef()) {
				const codeContent = codeBlockRef()!.innerText; // loaded

				if (codeContent) {
					navigator.clipboard.writeText(codeContent).then(() => {
						setCopied(true);
						setTimeout(() => setCopied(false), 2000);
					});
				}
			}
		};
		return (
			<div class="relative group w-full">
				{/* CSS-only fold: the checkbox drives the peer-checked styles, so it works without JS */}
				<Show when={foldable}>
					{/* fixed, so focusing it (a click on the label does) never scrolls the page to it */}
					<input id={foldId} type="checkbox" class="code-fold peer fixed top-0 left-0 size-px overflow-hidden opacity-0" />
				</Show>
				<pre
					{...rest}
					class={twMerge("w-full border bg-[var(--code-bg)] px-4 py-2.5 overflow-x-auto scrollbar scrollbar-rounded text-[var(--code-ink)]", foldable && "max-h-[calc(25lh+1.25rem)] overflow-y-hidden peer-checked:max-h-none print:max-h-none", local.class, local.className)}
					ref={setCodeBlockRef}
				>
					{local.children}
				</pre>
				<Show when={foldable}>
					<div class="absolute inset-x-px bottom-px flex items-end justify-center h-24 pb-3 bg-[linear-gradient(to_top,var(--code-bg)_35%,transparent)] peer-checked:hidden print:hidden">
						<label
							for={foldId}
							class="px-3 py-1 font-mono text-12 text-ink-2 bg-surface border border-rule rounded-full cursor-pointer shadow-pop transition-colors hover:text-ink"
						>
							展开 · {lines} 行
						</label>
					</div>
				</Show>
				<button
					class="absolute bg-transparent right-2 top-2 h-8 w-8 justify-center items-center flex rounded-md hover:bg-sprout-100 transition-all"
					onClick={copyToClipboard}
				>
					<div
						class={twMerge(
							"transition-all duration-slow group-hover:text-sprout-500",
							copied() ? "group-hover:i-ci:check" : "group-hover:i-ci:copy",
						)}
					/>
				</button>
			</div>
		);
	},
	code: (props: ParentProps & { class?: string; className?: string }) => {
		const [local, rest] = splitProps(props, ["class", "className", "children"]);
		return <code {...rest} class={twMerge("mdx-code", local.class, local.className)}>{local.children}</code>;
	},

	response: (props: ParentProps) => {
		return <span>{props.children}</span>;
	},
	void: (props: ParentProps) => {
		return <span>{props.children}</span>;
	},
	unknown: (props: ParentProps) => {
		return <span>{props.children}</span>;
	},

	QuickLinks: (props: QuickLinksProps) => (
		<QuickLinks {...props}>{props.children}</QuickLinks>
	),

	Emph: (props: EmphProps) => <Emph type={props.type}>{props.children}</Emph>,

	Reveal: (props: ParentProps) => <Reveal>{props.children}</Reveal>,

	Update: (props: ParentProps & { date?: string }) => {
		return (
			<div class="my-8 border-l-[3px] border-sprout-400 bg-sprout-50/40 pl-5 pr-4 py-3 rounded-r-md">
				<div class="flex items-center gap-1.5 mb-1.5">
					<div class="i-ri:quill-pen-line text-sprout-500 text-15" />
					<span class="font-mono text-12 text-sprout-600 font-bold tracking-widest uppercase">
						Update
					</span>
					<Show when={props.date}>
						<span class="text-sprout-300 text-12 mx-1.5">•</span>
						<span class="font-mono text-12 text-ink-2 tracking-wide">
							{props.date}
						</span>
					</Show>
				</div>
				<div class="text-15 leading-[1.7] text-ink prose-p:my-1.5 prose-a:text-sprout-600">
					{props.children}
				</div>
			</div>
		);
	},

	C: (props: ParentProps) => <span class="inline-flex px-0.5">
		<Comment>
			{props.children}
		</Comment>
	</span>,

	h1: (props: ParentProps) => (
		<div>
			<h1 {...props} class="prose-h1 flex justify-start items-center font-sans">
				<div class="rounded-full bg-sprout-400 w-1.5 h-8 mr-3 shadow-sm" />
				{props.children}
			</h1>
		</div>
	),
	h2: (props: ParentProps) => {
		return (
			<>
				<h2 {...props} class="prose-h2 flex justify-start items-center font-serif-cjk">
					<div class="rounded-full bg-sprout-400 w-1 h-6 mr-2.5 shadow-sm" />
					{props.children}
				</h2>
			</>
		);
	},
	h3: (props: ParentProps) => {
		return (
			<h3 {...props} class="prose-h3 flex justify-start items-center font-serif-cjk">
				<div class="rounded-full bg-sprout-300 w-1 h-5 mr-2 mb-px shadow-sm" />
				{props.children}
			</h3>
		);
	},
	h4: (props: ParentProps) => {
		return (
			<h4 {...props} class="prose-h4 flex justify-start items-center font-serif-cjk">
				<div class="rounded-full bg-sprout-200 w-1 h-4 mr-2 mb-px shadow-sm" />
				{props.children}
			</h4>
		);
	},
	h5: (props: ParentProps) => {
		return (
			<h5 {...props} class="prose-h5 flex justify-start items-center my-1 font-sans">
				<div class="px-2 py-2 mr-1 rounded-sm border border-2 border-sprout-200 shadow-md" />
				{props.children}
			</h5>
		);
	},
	h6: (props: ParentProps) => (
		<h6 {...props} class="prose-h6 flex justify-start items-center my-1 font-sans">
			<div class="px-1.5 py-1.5 mr-1 rounded-sm border border-2 border-sprout-200 shadow-md" />
			{props.children}
		</h6>
	),
	blockquote: (props: ParentProps) => (
		<blockquote class="my-7 border-l-2 border-sprout-300 pl-4.5 py-1 font-serif-cjk italic text-ink-2 text-15 leading-[1.8]">
			{props.children}
		</blockquote>
	),

	a: cstomLink,
	strong: (props: ParentProps) => <strong class="font-bold" {...props} />,

	img: imgContent,
	table: (props: ParentProps) => (
		<div class="my-7 max-w-full overflow-x-auto">
			<table class="my-0 w-max min-w-full">{props.children}</table>
		</div>
	),
	li: (props: ParentProps) => (
		<li {...props} class="mb-2 marker:text-sprout-400 whitespace-normal break-words">
			{props.children}
		</li>
	),
	ul: (props: ParentProps) => (
		<ul
			{...props}
			class="pl-6 mb-2 list-disc decoration-sprout-300 marker:text-sprout-400 max-w-full md:mx-4"
		>
			{props.children}
		</ul>
	),
	ol: (props: ParentProps) => (
		<ol {...props}
			class="pl-6 mb-2 list-decimal decoration-sprout-300 marker:text-sprout-400 max-w-full md:mx-4">
			{props.children}
		</ol>
	),
};

export default components;
