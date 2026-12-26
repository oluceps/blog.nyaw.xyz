import { createMemo, type Component } from "solid-js";
import { createAsync } from "@solidjs/router";
import cfg from "../constant";
import ky from "ky";

const Footer: Component = () => {
	const fetchOnlineStatus = async () => {
		try {
			const rsp = await ky.get(cfg.base_url + "/api/operational").json<any>();
			return { up: rsp.up, down: rsp.down };
		} catch {
			return undefined;
		}
	};

	const systat = createAsync(() => fetchOnlineStatus());

	const statusColor = createMemo(() => {
		const data = systat();
		if (!data) return "bg-ink-3";
		if (data.down === 0) return "bg-sprout-400";
		if (data.up === 0) return "bg-ink";
		return "bg-cerise-500";
	});

	const statusText = createMemo(() => {
		const data = systat();
		if (!data) return "operational";
		if (data.down === 0) return "operational";
		if (data.up === 0) return "down";
		return "degraded";
	});

	return (
		<div class="w-full relative flex flex-col">
			<div class="w-full flex items-center justify-between px-5 py-3 font-mono text-12 text-ink-3">
				<div
					class="flex items-center gap-1.25 cursor-pointer"
					onClick={() => window.open("https://status.nyaw.xyz", "_blank")}
				>
					<div class={`size-[5px] rounded-full ${statusColor()}`} />
					<span>{statusText()}</span>
				</div>
				<span>©2018–2026 {cfg.author}</span>
			</div>
		</div>
	);
};
export default Footer;
