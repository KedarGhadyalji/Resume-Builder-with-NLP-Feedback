// Starts the Python analyzer for `npm run dev`. `--setup` creates its virtual environment.
// A problem here never stops the frontend or backend: the script explains it and exits with 0.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const cwd = join(root, "analyzer");
const python = join(cwd, ".venv", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");

export function decide(env) {
  if (env.ANALYZER_ENABLED === "false") return { skip: "ANALYZER_ENABLED is false." };
  if (!env.ANALYZER_URL || !env.ANALYZER_API_KEY)
    return { skip: "Set ANALYZER_URL and ANALYZER_API_KEY in backend/.env." };
  let url;
  try {
    url = new URL(env.ANALYZER_URL);
  } catch {
    return { skip: "ANALYZER_URL is not a valid URL, for example http://localhost:8000" };
  }
  if (!["localhost", "127.0.0.1"].includes(url.hostname))
    return { skip: `ANALYZER_URL points to ${url.hostname}, so no local analyzer is needed.` };
  return { port: url.port || "80" };
}

const run = (cmd, args, stdio = "inherit") => spawnSync(cmd, args, { cwd, stdio }).status === 0;

function setup() {
  if (!existsSync(python)) {
    const made = [["python"], ["py", "-3"], ["python3"]].some(([cmd, ...args]) =>
      run(cmd, [...args, "-m", "venv", ".venv"]));
    if (!made) return fail("Could not create analyzer/.venv. Is Python installed?");
  }
  if (!run(python, ["--version"])) return fail("analyzer/.venv is broken. Delete that folder and run this again.");
  const pip = (...args) => run(python, ["-m", "pip", "install", ...args]);
  if (pip("-r", "requirements-dev.txt")) return console.log("Analyzer is ready.");
  console.log("spaCy could not be installed. Installing the lite set instead.");
  if (!pip("fastapi", "uvicorn", "pytest", "httpx")) return fail("The analyzer packages could not be installed.");
  console.log("Analyzer is ready in lite mode.");
}

function fail(message) {
  console.error(message);
  process.exitCode = 1;
}

function start() {
  const file = join(root, "backend", ".env");
  const fromFile = existsSync(file) ? parseEnv(readFileSync(file, "utf8").replace(/^\uFEFF/, "")) : {};
  const own = Object.entries(fromFile).filter(([name]) => name.startsWith("ANALYZER_"));
  const env = { ...Object.fromEntries(own), ...process.env }; // the shell wins, as with dotenv
  const { skip, port } = decide(env);
  const notStarted = (why) => console.log(`Analyzer not started. ${why} The rest of the app still runs.`);
  if (skip) return notStarted(skip);
  if (!existsSync(python) || !run(python, ["-c", "import fastapi, uvicorn"], "ignore"))
    return notStarted("Run `npm run setup:analyzer` first (delete analyzer/.venv if it is broken).");

  const child = spawn(python,
    ["-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", port, "--reload", "--reload-dir", "app"],
    { cwd, env, stdio: "inherit" });
  let stopping = false;
  for (const signal of ["SIGINT", "SIGTERM"])
    process.on(signal, () => {
      stopping = true;
      child.kill(signal);
    });
  child.on("error", (error) => notStarted(error.message));
  child.on("exit", (code) => {
    if (!stopping && code) notStarted(`It stopped with code ${code}; see the lines above.`);
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--setup")) setup();
  else start();
}
