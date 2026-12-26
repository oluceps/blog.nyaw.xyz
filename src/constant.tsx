// @ts-ignore
const base_url = import.meta.env.DEV
	? "http://localhost:3000"
	: "https://blog.nyaw.xyz";
export default {
	base_url,
	title: "Tabula Rasa",
	obj_store: "https://s3.nyaw.xyz/blog-assets",
	author: "Secirian",
	minisign_pubkey: `untrusted comment: minisign2 public key 6249711F9EEEE143
U0xD4e6eH3FJYv0MK0Z66ov+T4r1H2UlLUMjD/QMfhflcLSjHxg81/3V`,
	heartrate_endpoint: "wss://heartrate.nyaw.xyz/ws",
	taxonomies: [
		{
			feed: true,
			name: "tags",
		},
		{
			feed: true,
			name: "categories",
		},
	],
	description: "Secirian's blog. Place to place myself",
	license: "CC BY-SA 4.0",
	menu: [
		{
			name: "我?",
			url: "/me",
		},
		{
			name: "分类",
			url: "/taxonomy",
		},
		{
			name: "搜寻",
			url: "/search",
		},
		{
			name: "首頁",
			url: "/",
		},
	],
	about: {
		tags: ["恋词癖", "业余画师", "时区待定", "互联网考古爱好者"],
		lorem: ["循此苦旅 以达星辰", "廿一世紀 末日未接近時出生"],
	},
};
