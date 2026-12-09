const out = await Bun.build({
  entrypoints: ["./src/standalone/hero-net.ts"],
  outdir: "./public",
  format: "iife",
  naming: { entry: "hero-net.iife.js" },
  globalName: "HeroNetLib",
  minify: true,
});
if (!out.success) { console.error(out.logs); process.exit(1); }
console.log("built", out.outputs.map(o => o.path).join(", "));
