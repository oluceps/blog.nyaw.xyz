<p>
  <img src="https://assets.solidjs.com/banner?project=blog.nyaw.xyz&type=core" alt="Blog with SolidJS" />
</p>

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![MDX](https://img.shields.io/badge/MDX-1B1F24?style=for-the-badge&logo=mdx&logoColor=white)
![UnoCSS Badge](https://img.shields.io/badge/unocss-%23007AFF.svg?style=for-the-badge&logo=tailwindcss&logoColor=white)

## Fancy tools integrated

+ Tracking nixpkgs changes [link](https://blog.nyaw.xyz/nixpkgs-tracker)
+ Verify minisign signature with wasm [link](https://blog.nyaw.xyz/verify)
+ Heartrate broadcasting, built on Rust backend with Axum for high-performance WebSocket and gRPC communication. The data layer is powered by Protobuf for efficient binary serialization.

## TODO

- [x] update block
- [x] unlock hiding content with puzzle
- [x] twitter card generator

## 3rd Party Declaration

This repo includes few codes from other projects:

+ [GenRyuMin2 TW Regular v2.100](https://github.com/ButTaiwan/genryu-font/releases/tag/v2.100) at `scripts/fonts/GenRyuMin2TW-R.ttf.br` ([SIL OFL 1.1](./public/fonts/GenRyuMin-LICENSE.txt)). The build creates a WOFF2 subset for each article from this Brotli-compressed font.
+ [wasm-minisign-verify](https://github.com/threema-ch/wasm-minisign-verify) at `minisign/src` ([APACHE-2.0](./LICENSES/APACHE-2.0.txt), [MIT](./LICENSES/MIT-wasm-minisign-verify.txt))
+ [useRust](https://github.com/ollipal/useRust) at `minisign/*` ([MIT](./LICENSES/MIT-useRust.txt))

[![Netlify Status](https://api.netlify.com/api/v1/badges/47b58304-e525-43f8-96c4-6e51c8af5825/deploy-status)](https://app.netlify.com/projects/effortless-pasca-ac584c/deploys)
