require("esbuild").buildSync({
  entryPoints: ["../frontend/main.jsx"],
  bundle: true,
  minify: true,
  outdir: "dist",
  nodePaths: [__dirname + "/node_modules"],
});
