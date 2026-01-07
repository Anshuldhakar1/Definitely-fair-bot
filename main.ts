// main.ts
// Dev-only runner that allows `rs` to restart index.ts (nodemon-style)

import { spawn } from "bun";

let child: ReturnType<typeof spawn> | null = null;

function start() {
  child = spawn({
    cmd: ["bun", "run", "src/index.ts"],
    stdout: "inherit",
    stderr: "inherit",
    stdin: "inherit",
  });

  console.log("[dev] app started (type `rs` + Enter to restart)");
}

function restart() {
  if (child) {
    console.log("[dev] restarting...");
    child.kill();
    child = null;
  }
  start();
}

// initial start
start();

// listen for `rs`
process.stdin.setEncoding("utf8");
process.stdin.on("data", (data) => {
  if (typeof(data) === "string" &&
     data.trim() === "rs") {
    restart();
  }
});

// clean shutdown
function cleanup(signal: string) {
  console.log(`\n${signal} received. Shutting down...`);
  if (child) {
    child.kill();
    child = null;
  }
  process.exit(0);
}

process.on("SIGINT", () => cleanup("SIGINT"));
process.on("SIGTERM", () => cleanup("SIGTERM"));
