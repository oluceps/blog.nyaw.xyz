{
  inputs,
  pkgs,
  ...
}:
{

  overlays = [
    inputs.rust-overlay.overlays.default
  ];

  cachix.enable = true;
  cachix.pull = [ "wrangler" ];
  dotenv.enable = true;
  languages.javascript = {
    enable = true;
    npm.install.enable = false;
    pnpm.install.enable = false;
  };
  packages = with pkgs; [
    pnpm_12
    typescript
    biome
    # Keep the nightly before rustup: the rustup cargo/rustc proxies would shadow it.
    # rustup stays only because `userust build` requires it on PATH.
    (rust-bin.nightly.latest.default.override {
      extensions = [ "rust-src" ];
      targets = [ "wasm32-unknown-unknown" ];
    })
    rustup
    wasm-pack
    # netlify-cli
    inputs.wrangler.packages.x86_64-linux.default
    opencode
  ];
  # ++ [ inputs.wrangler.packages.${pkgs.system}.default ];
}
