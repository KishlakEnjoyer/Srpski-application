import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
run("cargo", [
  "build",
  "--locked",
  "--release",
  "-p",
  "srpski-wasm",
  "--target",
  "wasm32-unknown-unknown",
]);
const target = resolve(process.env.CARGO_TARGET_DIR ?? "target");
run("wasm-bindgen", [
  resolve(target, "wasm32-unknown-unknown/release/srpski_wasm.wasm"),
  "--target",
  "web",
  "--out-dir",
  "packages/platform-adapters/src/wasm",
]);
