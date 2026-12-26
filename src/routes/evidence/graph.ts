import cfg from "~/constant";

export type NodeKind = "core" | "key" | "account" | "email" | "domain" | "work";
export type EdgeStatus = "verified" | "asserted" | "pending";

/** `label` is shown verbatim; `key` is looked up under `links.*` in the dictionary. */
export type ProofLink = { url: string } & ({ label: string } | { key: string; args?: Record<string, string> });

export interface ProofStep {
	pending?: boolean;
	cmd?: string;
	links?: ProofLink[];
}

export interface GraphNode {
	id: string;
	kind: NodeKind;
	label: string;
	sub?: string;
	x: number;
	y: number;
	w?: number;
	fingerprint?: string;
	keyText?: string;
	keyUrl?: string;
	links?: ProofLink[];
}

export interface GraphEdge {
	id: string;
	from: string;
	to: string;
	label: string;
	status: EdgeStatus;
	/** Dictionary scope holding `title` and `steps.N`; defaults to `edges.<id>`. */
	text?: { scope: string; args: Record<string, string> };
	steps: ProofStep[];
}

export const SSH_FP = "SHA256:p9Up+DxjcImivTYhsuQTlPhTIlYr2aHojF3YJRrWBtM";
export const PGP_FP =
	"9F164A1AA6437ED91E85C721AAE71AD1DA532B733DC9AD8B776BB034802CB740";
export const MINISIGN_KEY = "RWS5RHdT9CpLB37kQdM+tHwW8xwOSwsA3xExt6PUt1X3VR0w3e7DRE9/";
const SSH_KEY =
	"sk-ssh-ed25519@openssh.com AAAAGnNrLXNzaC1lZDI1NTE5QG9wZW5zc2guY29tAAAAIH+HwSzDbhJOIs8cMuUaCsvwqfla4GY6EuD1yGuNkX6QAAAADnNzaDoxNjg5NTQzMzc1";

const README = "https://github.com/oluceps/oluceps/blob/main/README.md";
const COMMIT = (sha: string) => `https://github.com/oluceps/oluceps/commit/${sha}`;

export const GRAPH_W = 1100;
export const GRAPH_H = 670;

export const nodes: GraphNode[] = [
	{
		id: "core",
		kind: "core",
		label: "Identity core",
		x: 150,
		y: 340,
	},
	{
		id: "minisign",
		kind: "key",
		label: "minisign",
		sub: "74B2AF4537744B9",
		x: 150,
		y: 190,
		fingerprint: MINISIGN_KEY,
		keyText: cfg.minisign_pubkey,
		links: [{ label: "blog.nyaw.xyz/api/minisign", url: "https://blog.nyaw.xyz/api/minisign" }],
	},
	{
		id: "openpgp",
		kind: "key",
		label: "OpenPGP v6",
		sub: "9F164A1A…802CB740",
		x: 150,
		y: 340,
		fingerprint: PGP_FP,
		keyUrl: "https://raw.githubusercontent.com/oluceps/oluceps/refs/heads/main/public.asc",
		links: [
			{ key: "transition", url: "/evidence/keys/transition.txt" },
			{ key: "oldSig", url: "/evidence/keys/transition.old.asc" },
			{ key: "newSig", url: "/evidence/keys/transition.new.asc" },
			{ key: "oldRevoked", url: "/evidence/keys/old-revoked.asc" },
		],
	},
	{
		id: "sshsig",
		kind: "key",
		label: "SSHSIG",
		sub: "ed25519-sk · p9Up+Dxj…",
		x: 150,
		y: 490,
		fingerprint: SSH_FP,
		keyText: SSH_KEY,
		links: [{ label: "api.github.com/…/ssh_signing_keys", url: "https://api.github.com/users/oluceps/ssh_signing_keys" }],
	},
	{
		id: "github",
		kind: "account",
		label: "GitHub",
		sub: "oluceps",
		x: 470,
		y: 290,
		links: [{ label: "github.com/oluceps", url: "https://github.com/oluceps" }],
	},
	{
		id: "nyaw",
		kind: "domain",
		label: "nyaw.xyz",
		x: 470,
		y: 510,
		links: [{ label: "blog.nyaw.xyz", url: "https://blog.nyaw.xyz" }],
	},
	{
		id: "aeon",
		kind: "domain",
		label: "aeon.onl",
		x: 470,
		y: 600,
	},
	{ id: "m-i", kind: "email", label: "i@oluceps.uk", x: 770, y: 330 },
	{ id: "m-orcid", kind: "email", label: "orcid@aeon.onl", x: 770, y: 570 },
	{ id: "m-linux", kind: "email", label: "linux@oluceps.uk", x: 770, y: 450 },
	{
		id: "orcid",
		kind: "work",
		label: "ORCID",
		sub: "0009-0006-9008-1888",
		x: 1010,
		y: 570,
		w: 170,
		links: [{ label: "orcid.org/0009-0006-9008-1888", url: "https://orcid.org/0009-0006-9008-1888" }],
	},
	{
		id: "nixpkgs",
		kind: "work",
		label: "Nix / NixOS",
		sub: "100+ merged PR",
		x: 1010,
		y: 45,
		w: 150,
		links: [
			{ key: "mergedPr", url: "https://github.com/NixOS/nixpkgs/pulls?q=is%3Apr+is%3Amerged+author%3Aoluceps" },
			{ key: "sshCommit", args: { sha: "c2c632f" }, url: "https://github.com/NixOS/nixpkgs/commit/c2c632ff310bc090e5763fc4508edd0012ddc80a" },
			{ key: "pgpCommit", args: { sha: "405977f" }, url: "https://github.com/NixOS/nixpkgs/commit/405977f9064aab729d10ed950a52c024d8aeae28" },
		],
	},
	{
		id: "eunomia",
		kind: "work",
		label: "eunomia-bpf",
		sub: "Intern · eBPF/Wasm",
		x: 1010,
		y: 145,
		w: 150,
		links: [
			{ key: "orgPr", url: "https://github.com/search?q=org%3Aeunomia-bpf+is%3Apr+author%3Aoluceps&type=pullrequests" },
			{ key: "wasmCommits", url: "https://github.com/eunomia-bpf/wasm-bpf/commits?author=oluceps" },
		],
	},
	{
		id: "vaultix",
		kind: "work",
		label: "Vaultix",
		sub: "Author · Infra",
		x: 1010,
		y: 245,
		w: 150,
		links: [
			{ key: "ownCommits", url: "https://github.com/milieuim/vaultix/commits?author=oluceps" },
			{ key: "ownPr", url: "https://github.com/milieuim/vaultix/pulls?q=is%3Apr+author%3Aoluceps" },
		],
	},
	{
		id: "btrfs",
		kind: "work",
		label: "btrfs-progs",
		sub: "Mailing-list patch",
		x: 1010,
		y: 450,
		w: 150,
		links: [
			{ key: "rawMail", url: "https://lore.kernel.org/all/171320182308.8.1632190135551877582.308812139@oluceps.uk/" },
			{ key: "mergedCommit", url: "https://github.com/kdave/btrfs-progs/commit/6088039cf84f44e6a5a8f2e277d5f0a9387c6d3d" },
			{ key: "maintainerReply", url: "https://www.spinics.net/lists/linux-btrfs/msg145490.html" },
		],
	},
];

const emailEdge = (to: string, email: string, sha: string, full: string): GraphEdge => ({
	id: `github-${to}`,
	from: "github",
	to,
	label: sha,
	status: "verified",
	text: { scope: "email", args: { email, sha } },
	steps: [
		{
			cmd: `gh api repos/oluceps/oluceps/commits/${sha} \\\n  --jq '.commit.committer.email, .commit.verification.verified, .commit.verification.reason'`,
		},
		{
			cmd: `curl -s ${COMMIT(full)}.patch | sed -n 2p`,
		},
		{
			links: [{ key: "commit", args: { sha }, url: COMMIT(full) }],
		},
	],
});

export const edges: GraphEdge[] = [
	{
		id: "sshsig-github",
		from: "sshsig",
		to: "github",
		label: "ssh_signing_keys",
		status: "verified",
		steps: [
			{
				cmd: "curl -s https://api.github.com/users/oluceps/ssh_signing_keys \\\n  | jq -r '.[].key' | ssh-keygen -lf -",
				links: [{ label: "ssh_signing_keys", url: "https://api.github.com/users/oluceps/ssh_signing_keys" }],
			},
		],
	},
	{
		id: "minisign-github",
		from: "minisign",
		to: "github",
		label: "README",
		status: "verified",
		steps: [
			{
				cmd: `curl -s https://raw.githubusercontent.com/oluceps/oluceps/main/README.md | grep -o '${MINISIGN_KEY}'`,
				links: [{ label: "README", url: README }],
			},
			{
				cmd: "curl -s https://blog.nyaw.xyz/api/minisign",
			},
		],
	},
	{
		id: "openpgp-github",
		from: "openpgp",
		to: "github",
		label: "README · public.asc",
		status: "verified",
		steps: [
			{
				cmd: "curl -s https://raw.githubusercontent.com/oluceps/oluceps/main/public.asc | sq inspect",
				links: [{ label: "README", url: README }],
			},
			{
				cmd: "curl -s https://api.github.com/users/oluceps/gpg_keys | jq '.[].key_id'",
				links: [
					{ key: "transition", url: "/evidence/keys/transition.txt" },
					{ key: "oldSig", url: "/evidence/keys/transition.old.asc" },
					{ key: "newSig", url: "/evidence/keys/transition.new.asc" },
				],
			},
		],
	},
	{
		id: "sshsig-nyaw",
		from: "sshsig",
		to: "nyaw",
		label: "TXT ssh-fp",
		status: "verified",
		text: { scope: "domain", args: { domain: "nyaw.xyz" } },
		steps: [
			{
				cmd: `dig +short TXT nyaw.xyz | grep ssh-fp\n# expected: "ssh-fp=${SSH_FP}"`,
			},
			{
				cmd: `ssh-keygen -Y verify -n file -I oluceps -s domains.txt.sig \\\n  -f <(echo "oluceps ${SSH_KEY}") < domains.txt`,
				links: [
					{ label: "domains.txt", url: "/evidence/claims/domains.txt" },
					{ label: "domains.txt.sig", url: "/evidence/claims/domains.txt.sig" },
				],
			},
		],
	},
	{
		id: "sshsig-aeon",
		from: "sshsig",
		to: "aeon",
		label: "TXT ssh-fp",
		status: "verified",
		text: { scope: "domain", args: { domain: "aeon.onl" } },
		steps: [
			{
				cmd: `dig +short TXT aeon.onl | grep ssh-fp\n# expected: "ssh-fp=${SSH_FP}"`,
			},
			{
				cmd: `ssh-keygen -Y verify -n file -I oluceps -s domains.txt.sig \\\n  -f <(echo "oluceps ${SSH_KEY}") < domains.txt`,
				links: [
					{ label: "domains.txt", url: "/evidence/claims/domains.txt" },
					{ label: "domains.txt.sig", url: "/evidence/claims/domains.txt.sig" },
				],
			},
		],
	},
	emailEdge("m-i", "i@oluceps.uk", "d478d52", "d478d52f181aa0ffa9f2298ea596f871cdc9ffb6"),
	emailEdge("m-orcid", "orcid@aeon.onl", "60dd475", "60dd475ceee5820acc7d064582814a35737934b9"),
	emailEdge("m-linux", "linux@oluceps.uk", "bbb01aa", "bbb01aa2cca0e52d0ce2ff2d00749b9b0c215240"),
	{
		id: "m-orcid-orcid",
		from: "m-orcid",
		to: "orcid",
		label: "verified",
		status: "verified",
		steps: [
			{
				cmd: "curl -s -H 'Accept: application/json' \\\n  https://pub.orcid.org/v3.0/0009-0006-9008-1888/email \\\n  | jq '.email[] | {email, verified}'",
				links: [{ label: "orcid.org/0009-0006-9008-1888", url: "https://orcid.org/0009-0006-9008-1888" }],
			},
		],
	},
	{
		id: "github-nixpkgs",
		from: "github",
		to: "nixpkgs",
		label: "author:oluceps",
		status: "verified",
		steps: [
			{
				links: [{ key: "mergedPr", url: "https://github.com/NixOS/nixpkgs/pulls?q=is%3Apr+is%3Amerged+author%3Aoluceps" }],
			},
		],
	},
	{
		id: "m-i-nixpkgs",
		from: "m-i",
		to: "nixpkgs",
		label: "signed commit",
		status: "verified",
		steps: [
			{
				links: [
					{ label: "c2c632f (SSH)", url: "https://github.com/NixOS/nixpkgs/commit/c2c632ff310bc090e5763fc4508edd0012ddc80a" },
					{ label: "405977f (PGP)", url: "https://github.com/NixOS/nixpkgs/commit/405977f9064aab729d10ed950a52c024d8aeae28" },
				],
			},
		],
	},
	{
		id: "github-eunomia",
		from: "github",
		to: "eunomia",
		label: "author:oluceps",
		status: "verified",
		steps: [{ links: [{ key: "prSearch", url: "https://github.com/search?q=org%3Aeunomia-bpf+is%3Apr+author%3Aoluceps&type=pullrequests" }] }],
	},
	{
		id: "github-vaultix",
		from: "github",
		to: "vaultix",
		label: "author:oluceps",
		status: "verified",
		steps: [{ links: [{ key: "ownCommits", url: "https://github.com/milieuim/vaultix/commits?author=oluceps" }] }],
	},
	{
		id: "m-linux-btrfs",
		from: "m-linux",
		to: "btrfs",
		label: "From:",
		status: "verified",
		steps: [
			{
				links: [
					{ key: "rawMail", url: "https://lore.kernel.org/all/171320182308.8.1632190135551877582.308812139@oluceps.uk/" },
					{ key: "mergedCommit", url: "https://github.com/kdave/btrfs-progs/commit/6088039cf84f44e6a5a8f2e277d5f0a9387c6d3d" },
				],
			},
		],
	},
];

const ROOTS = new Set(["core", "minisign", "openpgp", "sshsig"]);

/** Shortest chain of edges from any identity root to `target` (BFS over incoming edges). */
export function pathToRoot(target: string): GraphEdge[] {
	if (ROOTS.has(target)) return [];
	const prev = new Map<string, GraphEdge>();
	const queue = [target];
	const seen = new Set(queue);
	while (queue.length) {
		const cur = queue.shift()!;
		for (const e of edges) {
			if (e.to !== cur || seen.has(e.from)) continue;
			prev.set(e.from, e);
			if (ROOTS.has(e.from)) {
				const chain: GraphEdge[] = [];
				for (let n = e.from; n !== target; n = prev.get(n)!.to) chain.push(prev.get(n)!);
				return chain;
			}
			seen.add(e.from);
			queue.push(e.from);
		}
	}
	return [];
}

/** Every node that can reach `target` by following edges forward. */
export function ancestors(target: string): Set<string> {
	const out = new Set<string>();
	const stack = [target];
	while (stack.length) {
		const cur = stack.pop()!;
		for (const e of edges) {
			if (e.to === cur && !out.has(e.from)) {
				out.add(e.from);
				stack.push(e.from);
			}
		}
	}
	return out;
}
