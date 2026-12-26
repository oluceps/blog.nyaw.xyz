import * as i18n from "@solid-primitives/i18n";
import { createSignal, onMount } from "solid-js";
import { getRequestEvent, isServer } from "solid-js/web";

export type Locale = "zh" | "en";
export const LOCALE_COOKIE = "ev-lang";
const ONE_YEAR = 60 * 60 * 24 * 365;

const zh = {
	ui: {
		docTitle: "evidence · oluceps",
		description: "以三把公钥为根的身份与贡献关联图。",
		byline: "oluceps · evidence",
		title: "最短验证路径 / PoW",
		path: "最短验证路径",
		keyText: "公钥全文",
		source: "来源",
		loading: "加载中…",
		loadFailed: "加载失败：{{ error }}",
		fingerprint: "fingerprint",
		notesTitle: "资料说明",
		notes: [
			"数字为静态快照，请以来源记录为准。命令均可在本地独立执行。",
			"本页用于第三方核验参考，已声明请求搜索引擎不予收录。",
		],
		language: "语言",
		status: { verified: "已验证", asserted: "自述", pending: "待发布" },
		groups: { core: "身份核心", hub: "账号与域名", email: "邮箱", work: "工作" },
	},
	nodes: {
		core: { label: "身份核心", detail: "三把长期公钥构成身份根。其余节点都应能沿连线回到这里。" },
		minisign: { detail: "Ed25519 minisign 公钥，用于签署文件与声明。" },
		openpgp: { detail: "OpenPGP v6 证书，2026-11-10 起替代旧证书 5E45FB64…（superseded）。" },
		sshsig: { detail: "FIDO2 硬件 SSH 密钥（sk-ssh-ed25519），以 SSHSIG 格式签署文件、声明与 git 提交。" },
		github: { detail: "主要代码身份。三把钥匙都由此账号公开发布，并由它延伸到已验证的邮箱。" },
		nyaw: { detail: "本博客所在域名。" },
		aeon: { detail: "第二个自有域名。" },
		"m-i": { detail: "历史邮箱，域名已过期；仍是 GitHub 已验证邮箱。" },
		"m-orcid": { detail: "ORCID 使用的邮箱；GitHub 已验证邮箱。" },
		"m-linux": { detail: "邮件列表贡献使用的地址；GitHub 已验证邮箱。" },
		orcid: { detail: "学术身份记录。ORCID 个人链接另列有 github.com/oluceps 与 blog.nyaw.xyz（单向自述）。" },
		nixpkgs: { detail: "Nixpkgs 软件包与系统模块维护，提交构建修复、版本更新及功能改进。" },
		eunomia: { detail: "eBPF 与 Wasm 工具链开发，改进 CLI 数据目录逻辑，并适配多架构构建。" },
		vaultix: { sub: "作者 · Infra", detail: "面向 NixOS 的 Rust 密钥管理工具，支持并行加密与模板化密钥分发。" },
		btrfs: { sub: "邮件列表补丁", detail: "向 linux-btrfs 邮件列表提交帮助文字修正，已由维护者合入 devel。" },
	},
	links: {
		mergedPr: "已合并 PR",
		sshCommit: "SSH 签名提交 {{ sha }}",
		pgpCommit: "PGP 签名提交 {{ sha }}",
		transition: "迁移声明",
		oldSig: "旧钥签名",
		newSig: "新钥签名",
		oldRevoked: "旧证书及撤销",
		orgPr: "组织内个人 PR",
		wasmCommits: "wasm-bpf 提交",
		ownCommits: "个人提交",
		ownPr: "个人 PR",
		prSearch: "PR 搜索",
		rawMail: "原始邮件",
		mergedCommit: "合入提交",
		maintainerReply: "维护者回复",
		commit: "提交 {{ sha }}",
	},
	email: {
		title: "oluceps 拥有 {{ email }}",
		steps: [
			"oluceps/oluceps 中提交 {{ sha }} 以 {{ email }} 作为 author/committer，并由 SSHSIG 签名；GitHub 只在邮箱属于签名账号的已验证邮箱时判定 valid。",
			"原始 patch 的 From 行给出同一邮箱。",
			"网页端提交页显示 Verified 绿标。",
		],
	},
	domain: {
		title: "SSHSIG 持有者控制 {{ domain }}",
		steps: ["域名 TXT 记录公布 SSHSIG 指纹。", "SSHSIG 签署了同时列出两个域名的声明。"],
	},
	edges: {
		"sshsig-github": {
			title: "oluceps 登记了该 SSH 签名密钥",
			steps: ["GitHub 公开 API 列出账号的 SSH 签名密钥，其中一把指纹与本钥一致。"],
		},
		"minisign-github": {
			title: "oluceps 发布了 minisign 公钥",
			steps: ["用户名仓库 oluceps/oluceps 的 README 列出公钥；该仓库只有账号本人可写。", "与本站接口返回的公钥比对。"],
		},
		"openpgp-github": {
			title: "oluceps 发布了 OpenPGP v6 证书",
			steps: [
				"README 列出 v6 指纹，并链接仓库内 public.asc。",
				"旧证书 5E45FB643F7092CF 仍登记在 GitHub GPG keys 中；新旧密钥双签了迁移声明。",
			],
		},
		"m-orcid-orcid": {
			title: "ORCID 记录的已验证邮箱为 orcid@aeon.onl",
			steps: ["ORCID 公开 API 列出 orcid@aeon.onl，且 verified 为 true；ORCID 只在邮箱持有者点击确认后标记验证。"],
		},
		"github-nixpkgs": { title: "Nixpkgs PR 作者为 oluceps", steps: ["PR 作者由 GitHub 账号直接记录。"] },
		"m-i-nixpkgs": {
			title: "Nixpkgs 签名提交使用 i@oluceps.uk",
			steps: ["提交的作者与提交者邮箱为 i@oluceps.uk，分别带 SSH / PGP 签名。"],
		},
		"github-eunomia": { title: "eunomia-bpf 贡献作者为 oluceps", steps: ["组织内 PR 与提交由 GitHub 账号记录。"] },
		"github-vaultix": { title: "Vaultix 提交作者为 oluceps", steps: ["仓库提交由 GitHub 账号记录。"] },
		"m-linux-btrfs": {
			title: "btrfs-progs 补丁发件人为 linux@oluceps.uk",
			steps: ["lore.kernel.org 原始邮件的 From 与合入提交的 author 均为 linux@oluceps.uk；该提交本身无签名。"],
		},
	},
};

type Dict = typeof zh;

const en: Dict = {
	ui: {
		docTitle: "evidence · oluceps",
		description: "Identity and contribution graph rooted in three public keys.",
		byline: "oluceps · evidence",
		title: "Shortest Verification Path / PoW",
		path: "Shortest verification path",
		keyText: "Full public key",
		source: "Source",
		loading: "Loading…",
		loadFailed: "Failed to load: {{ error }}",
		fingerprint: "fingerprint",
		notesTitle: "Notes",
		notes: [
			"Counts are static snapshots; the linked sources are authoritative. Every command can be run locally and independently.",
			"This page is a reference for third-party verification and asks search engines not to index it.",
		],
		language: "Language",
		status: { verified: "Verified", asserted: "Self-asserted", pending: "Pending" },
		groups: { core: "Identity core", hub: "Account & domains", email: "Email", work: "Work" },
	},
	nodes: {
		core: {
			label: "Identity core",
			detail: "Three long-term public keys form the root of identity. Every other node should trace back here along the edges.",
		},
		minisign: { detail: "Ed25519 minisign public key, used to sign files and statements." },
		openpgp: { detail: "OpenPGP v6 certificate; since 2026-11-10 it supersedes the old certificate 5E45FB64…." },
		sshsig: {
			detail: "FIDO2 hardware SSH key (sk-ssh-ed25519); signs files, statements and git commits in the SSHSIG format.",
		},
		github: {
			detail: "Primary code identity. All three keys are published by this account, and it extends to the verified email addresses.",
		},
		nyaw: { detail: "Domain hosting this blog." },
		aeon: { detail: "Second self-owned domain." },
		"m-i": { detail: "Legacy address on an expired domain; still a verified GitHub email." },
		"m-orcid": { detail: "Address used for ORCID; a verified GitHub email." },
		"m-linux": { detail: "Address used for mailing-list contributions; a verified GitHub email." },
		orcid: {
			detail: "Academic identity record. Its personal links also list github.com/oluceps and blog.nyaw.xyz (self-asserted).",
		},
		nixpkgs: { detail: "Maintains Nixpkgs packages and NixOS modules: build fixes, version bumps and feature work." },
		eunomia: {
			detail: "Worked on the eBPF / Wasm toolchain: reworked CLI data-directory logic and added multi-arch builds.",
		},
		vaultix: { sub: "Author · Infra", detail: "Rust secret-management tool for NixOS, with parallel encryption and templated secret deployment." },
		btrfs: { sub: "Mailing-list patch", detail: "Help-text fix sent to the linux-btrfs list and merged into devel by the maintainer." },
	},
	links: {
		mergedPr: "Merged PRs",
		sshCommit: "SSH-signed commit {{ sha }}",
		pgpCommit: "PGP-signed commit {{ sha }}",
		transition: "Transition statement",
		oldSig: "Old-key signature",
		newSig: "New-key signature",
		oldRevoked: "Old cert & revocation",
		orgPr: "PRs in the org",
		wasmCommits: "wasm-bpf commits",
		ownCommits: "Commits",
		ownPr: "PRs",
		prSearch: "PR search",
		rawMail: "Original mail",
		mergedCommit: "Merged commit",
		maintainerReply: "Maintainer reply",
		commit: "Commit {{ sha }}",
	},
	email: {
		title: "oluceps owns {{ email }}",
		steps: [
			"Commit {{ sha }} in oluceps/oluceps has {{ email }} as author/committer and is SSHSIG-signed; GitHub reports it valid only if the address is a verified email of the signing account.",
			"The From line of the raw patch shows the same address.",
			"The commit page on github.com shows the green Verified badge.",
		],
	},
	domain: {
		title: "The SSHSIG key holder controls {{ domain }}",
		steps: [
			"The domain's TXT record publishes the SSHSIG fingerprint.",
			"The SSHSIG key signed a statement listing both domains.",
		],
	},
	edges: {
		"sshsig-github": {
			title: "oluceps registered this SSH signing key",
			steps: ["GitHub's public API lists the account's SSH signing keys; one fingerprint matches this key."],
		},
		"minisign-github": {
			title: "oluceps published the minisign public key",
			steps: [
				"The README of the profile repository oluceps/oluceps lists the key; only the account owner can write to it.",
				"Compare with the key served by this site's API.",
			],
		},
		"openpgp-github": {
			title: "oluceps published the OpenPGP v6 certificate",
			steps: [
				"The README lists the v6 fingerprint and links public.asc in the repository.",
				"The old certificate 5E45FB643F7092CF is still registered in GitHub's GPG keys; old and new keys both signed the transition statement.",
			],
		},
		"m-orcid-orcid": {
			title: "orcid@aeon.onl is the verified email of the ORCID record",
			steps: [
				"ORCID's public API lists orcid@aeon.onl with verified = true; ORCID marks an address verified only after its holder confirms it.",
			],
		},
		"github-nixpkgs": { title: "Nixpkgs PRs are authored by oluceps", steps: ["PR authorship is recorded by the GitHub account."] },
		"m-i-nixpkgs": {
			title: "Signed Nixpkgs commits use i@oluceps.uk",
			steps: ["Author and committer are i@oluceps.uk, signed with SSH and PGP respectively."],
		},
		"github-eunomia": {
			title: "eunomia-bpf contributions are authored by oluceps",
			steps: ["PRs and commits in the org are recorded by the GitHub account."],
		},
		"github-vaultix": { title: "Vaultix commits are authored by oluceps", steps: ["Repository commits are recorded by the GitHub account."] },
		"m-linux-btrfs": {
			title: "The btrfs-progs patch was sent from linux@oluceps.uk",
			steps: [
				"Both the From of the original mail on lore.kernel.org and the author of the merged commit are linux@oluceps.uk; the commit itself is unsigned.",
			],
		},
	},
};

const dictionaries: Record<Locale, i18n.Flatten<Dict>> = {
	zh: i18n.flatten(zh),
	en: i18n.flatten(en),
};

export function pickLocale(langs: readonly string[]): Locale {
	for (const raw of langs) {
		const l = raw.trim().toLowerCase();
		if (l.startsWith("zh")) return "zh";
		if (l.startsWith("en")) return "en";
	}
	return "en";
}

function parseAcceptLanguage(header: string): string[] {
	return header
		.split(",")
		.map((part) => {
			const [tag, ...params] = part.trim().split(";");
			const q = params.find((p) => p.trim().startsWith("q="));
			return { tag: tag ?? "", q: q ? Number(q.trim().slice(2)) || 0 : 1 };
		})
		.filter((x) => x.tag && x.q > 0)
		.sort((a, b) => b.q - a.q)
		.map((x) => x.tag);
}

function readCookie(cookie: string | null | undefined): Locale | undefined {
	const m = cookie?.match(new RegExp(`(?:^|;\\s*)${LOCALE_COOKIE}=(zh|en)`));
	return m ? (m[1] as Locale) : undefined;
}

function initialLocale(): Locale {
	if (isServer) {
		const headers = getRequestEvent()?.request.headers;
		return (
			readCookie(headers?.get("cookie")) ??
			pickLocale(parseAcceptLanguage(headers?.get("accept-language") ?? ""))
		);
	}
	// During hydration, reuse what the server rendered so markup matches.
	const rendered = document.querySelector<HTMLElement>("[data-ev-lang]")?.dataset.evLang;
	if (rendered === "zh" || rendered === "en") return rendered;
	return readCookie(document.cookie) ?? pickLocale(navigator.languages);
}

export type Translate = (key: string, args?: i18n.BaseTemplateArgs | undefined) => string;

export function createLocale() {
	const [locale, setLocaleSignal] = createSignal<Locale>(initialLocale());

	// A prerendered page carries no Accept-Language; fall back to the browser.
	onMount(() => {
		const chosen = readCookie(document.cookie) ?? pickLocale(navigator.languages);
		if (chosen !== locale()) setLocaleSignal(chosen);
	});

	const raw = i18n.translator(() => dictionaries[locale()], i18n.resolveTemplate) as unknown as (
		key: string,
		args?: i18n.BaseTemplateArgs | undefined,
	) => unknown;
	const t: Translate = (key, args) => {
		const v = raw(key, args);
		return typeof v === "string" ? v : key;
	};
	const has = (key: string) => typeof raw(key) === "string";

	const setLocale = (next: Locale) => {
		document.cookie = `${LOCALE_COOKIE}=${next}; path=/evidence; max-age=${ONE_YEAR}; samesite=lax`;
		setLocaleSignal(next);
	};

	return { locale, setLocale, t, has };
}
