// @refresh reload
import { createHandler, StartServer } from "@solidjs/start/server";

// The browser can finish the preload before Solid hydrates the page.
declare module "solid-js" {
	namespace JSX {
		interface ExplicitAttributes {
			onload: string;
		}
	}
}

const tsangerStyles = "https://ik.imagekit.io/jbmmi2tjo/tsanger/result.css?updatedAt=1730028200536";

export default createHandler(() => (
	<StartServer
		document={({ assets, children, scripts }) => (
			<html lang="zh-CN">
				<head>
					<meta charset="utf-8" />
					<meta name="color-scheme" content="only light" />
					<meta name="viewport" content="width=device-width, initial-scale=1" />
					<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
					<link rel="alternate" type="application/rss+xml" title="Tabula Rasa" href="/rss.xml" />
					<link rel="sitemap" type="application/xml" href="/sitemap.xml" />
					<link rel="preconnect" href="https://fonts.googleapis.com" />
					<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="" />
					<link rel="preload" as="font" type="font/woff2" href="/wotfard-regular-webfont.woff2" crossorigin="anonymous" />
					<link rel="preconnect" href="https://ik.imagekit.io" crossorigin="anonymous" />
					<link rel="preload" as="style" href={tsangerStyles} attr:onload="this.onload=null;this.rel='stylesheet'" />
					<noscript><link rel="stylesheet" href={tsangerStyles} /></noscript>
					{assets}
				</head>
				<body>
					<div id="app">{children}</div>
					{scripts}
				</body>
			</html>
		)}
	/>
));
