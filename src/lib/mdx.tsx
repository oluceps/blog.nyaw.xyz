import {
	createContext,
	useContext,
	type Component,
	type ParentProps,
} from "solid-js";
import { Dynamic } from "solid-js/web";

// Replacement for solid-mdx. MDX's `providerImportSource` (vite.config.ts) points here.

// biome-ignore lint/suspicious/noExplicitAny: MDX components take arbitrary props
export type MDXComponents = Record<string, Component<any>>;

/**
 * MDX compiles markdown `<p>` to `<_components.p>`, which Solid treats as a
 * component, so every intrinsic HTML/SVG tag needs one that renders the element.
 */
const INTRINSIC_TAGS = `
a abbr acronym address altGlyph altGlyphDef altGlyphItem animate
animateColor animateMotion animateTransform applet area article aside audio
b base basefont bdi bdo bgsound big blink blockquote body br button canvas
caption center circle cite clipPath code col colgroup color-profile content
cursor data datalist dd defs del desc details dfn dialog dir div dl dt
ellipse em embed feBlend feColorMatrix feComponentTransfer feComposite
feConvolveMatrix feDiffuseLighting feDisplacementMap feDistantLight feFlood
feFuncA feFuncB feFuncG feFuncR feGaussianBlur feImage feMerge feMergeNode
feMorphology feOffset fePointLight feSpecularLighting feSpotLight feTile
feTurbulence fieldset figcaption figure filter font font-face
font-face-format font-face-name font-face-src font-face-uri footer
foreignObject form frame frameset g glyph glyphRef h1 h2 h3 h4 h5 h6 head
header hgroup hkern hr html i iframe image img input ins kbd keygen label
legend li line linearGradient link main map mark marker marquee mask math
menu menuitem meta metadata meter missing-glyph mpath nav nobr noembed
noframes noscript object ol optgroup option output p param path pattern
picture plaintext polygon polyline portal pre progress q radialGradient rb
rect rp rt rtc ruby s samp script section select set shadow slot small
source spacer span stop strike strong style sub summary sup svg switch
symbol table tbody td template text textPath textarea tfoot th thead time
title tr track tref tspan tt u ul use var video view vkern wbr xmp
`
	.trim()
	.split(/\s+/);

const intrinsic: MDXComponents = Object.fromEntries(
	INTRINSIC_TAGS.map((tag) => [
		tag,
		(props: object) => <Dynamic component={tag} {...props} />,
	]),
);

const MDXContext = createContext<MDXComponents>(intrinsic);

/** Components given here override the enclosing provider's, tag by tag. */
export function MDXProvider(props: ParentProps<{ components?: MDXComponents }>) {
	const parent = useContext(MDXContext);
	return (
		<MDXContext.Provider value={{ ...parent, ...props.components }}>
			{props.children}
		</MDXContext.Provider>
	);
}

export function useMDXComponents(): MDXComponents {
	return useContext(MDXContext);
}
