// uno.config.ts
import {
	defineConfig,
	presetTypography,
	transformerDirectives,
	presetIcons,
	presetWebFonts,
	transformerVariantGroup,
	presetWind3,
} from "unocss";
import { presetScrollbar } from "unocss-preset-scrollbar";

const SANS = [
	"Wotfard",
	"PingFang SC",
	"Hiragino Sans GB",
	"TsangerYunHei W04",
	"sans-serif",
];

/** Geist Mono is self-hosted from public/fonts (see @font-face in src/style.css). */
const MONO = [
	"Geist Mono",
	"ui-monospace",
	"SFMono-Regular",
	"Menlo",
	"Consolas",
	"PingFang SC",
	"Microsoft YaHei",
	"monospace",
];

/** A palette scale whose CSS variables hold "r g b" channels, so opacity modifiers work. */
const channels = (name: string, shades: number[]): Record<number, string> =>
	Object.fromEntries(
		shades.map((s) => [s, `rgb(var(--${name}-${s}) / %alpha)`]),
	);

export default defineConfig({
	safelist: ["i-ci-chevron-big-up"],
	transformers: [transformerDirectives(), transformerVariantGroup()],
	shortcuts: {
		btn: "py-2 px-4 font-semibold rounded-lg shadow-md",
	},

	theme: {
		fontSize: {
			sm: "15px",
			md: "17px",
			// Type scale: text-12 … text-32. Nothing below 12px.
			12: ["12px", "1.5"],
			13: ["13px", "1.5"],
			15: ["15px", "1.6"],
			17: ["17px", "1.8"],
			22: ["22px", "1.35"],
			32: ["32px", "1.25"],
		},
		boxShadow: {
			pop: "var(--shadow-pop)",
		},
		easing: {
			DEFAULT: "var(--ease-out)",
			out: "var(--ease-out)",
			spring: "var(--ease-spring)",
		},
		duration: {
			DEFAULT: "var(--t-base)",
			fast: "var(--t-fast)",
			base: "var(--t-base)",
			slow: "var(--t-slow)",
		},

		fontFamily: {
			// Wotfard's @font-face is limited to ASCII, so it must come first;
			// CJK falls through to the faces after it.
			display: SANS,
			sans: SANS,
			serif: ["PingFang SC", "Hiragino Sans GB", "Wotfard", "Microsoft YaHei"],
			"serif-cjk": [
				"GenRyuMin",
				"Noto Serif SC",
				"Source Han Serif SC",
				"Noto Serif CJK SC",
				"Songti SC",
				"STSong",
				"serif",
			],
			mono: MONO,
		},

		breakpoints: {
			sm: "640px",
			md: "768px",
			lg: "1024px",
			xl: "1280px",
			"2xl": "1440px",
			"3xl": "1920px",
			"4xl": "2560px",
		},
		colors: {
			// Semantic tokens (see :root in src/style.css). Plain var() colors
			// ignore opacity modifiers; use the channel-based scales for those.
			paper: { DEFAULT: "var(--bg)" },
			surface: { DEFAULT: "var(--surface)" },
			rule: { DEFAULT: "var(--rule)" },
			ink: {
				DEFAULT: "var(--ink-1)",
				1: "var(--ink-1)",
				2: "var(--ink-2)",
				3: "var(--ink-3)",
			},
			accent: {
				DEFAULT: "var(--accent)",
				ink: "var(--accent-ink)",
				soft: "var(--accent-soft)",
			},
			season: {
				spring: "var(--spring)",
				summer: "var(--summer)",
				autumn: "var(--autumn)",
				winter: "var(--winter)",
			},
			sprout: channels("sprout", [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]),
			chill: channels("chill", [50, 200, 300]),
			ouchi: channels("ouchi", [50, 300, 400, 500, 600]),
			cerise: channels("cerise", [50, 100, 200, 300, 400, 500, 700, 900]),
		},
	},
	presets: [
		presetWind3(),
		presetTypography({
			cssExtend: {
				"blockquote p:first-of-type::before": { content: "none" },
				"blockquote p:first-of-type::after": { content: "none" },
				"code, kbd, samp, pre": {
					"font-family": MONO.map((f) => (f.includes(" ") ? `"${f}"` : f)).join(", "),
				},
				"code::before": {
					content: "none",
				},
				"code::after": {
					content: "none",
				},
				a: {
					"text-decoration-color": "rgb(var(--sprout-300))",
				},
				h1: {
					margin: "1rem 0", // h1 is always at the top of the page, so only margin 1 * root font size
					"font-size": "1.65em",
				},
				h2: {
					margin: "1.75em 0 .5em",
					"font-size": "1.55em",
				},
				pre: {
					color: "var(--code-ink)", // Match vitesse-light default color
				},
				"pre code": {
					color: "inherit",
				},
			},
		}),
		presetIcons({
			collections: {
				evidence: {
					orcid: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="currentColor" d="M12 0C5.372 0 0 5.372 0 12s5.372 12 12 12 12-5.372 12-12S18.628 0 12 0zM7.369 4.378c.525 0 .947.431.947.947s-.422.947-.947.947a.95.95 0 0 1-.947-.947c0-.525.422-.947.947-.947zm-.722 3.038h1.444v10.041H6.647V7.416zm3.562 0h3.9c3.712 0 5.344 2.653 5.344 5.025 0 2.578-2.016 5.025-5.325 5.025h-3.919V7.416zm1.444 1.303v7.444h2.297c3.272 0 4.022-2.484 4.022-3.722 0-2.016-1.284-3.722-4.097-3.722h-2.222z"/></svg>',
				},
			},
		}),
		presetScrollbar({}),
		presetWebFonts({
			provider: "bunny",
			fonts: {
				serif: ["spectral"],
			},
		}),
	],
});
