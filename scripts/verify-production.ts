import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { once } from "node:events";
import { access } from "node:fs/promises";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function availablePort(): Promise<number> {
  const listener = net.createServer();
  listener.listen(0, "127.0.0.1");
  await once(listener, "listening");
  const address = listener.address();
  assert(
    address && typeof address === "object",
    "Could not allocate a test port",
  );
  const { port } = address;
  listener.close();
  await once(listener, "close");
  return port;
}

async function waitUntilListening(
  child: ChildProcessWithoutNullStreams,
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    let output = "";
    const timeout = setTimeout(() => {
      reject(new Error(`Production server did not start. Output: ${output}`));
    }, 15_000);

    const onData = (chunk: Buffer) => {
      output += chunk.toString();
      if (output.includes("Frontend:")) {
        clearTimeout(timeout);
        resolve();
      }
    };
    child.stdout.on("data", onData);
    child.stderr.on("data", onData);
    child.once("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    child.once("exit", (code) => {
      clearTimeout(timeout);
      reject(
        new Error(
          `Production server exited early (${code}). Output: ${output}`,
        ),
      );
    });
  });
}

async function stop(child: ChildProcessWithoutNullStreams) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exited = once(child, "exit");
  const forceKill = setTimeout(() => child.kill("SIGKILL"), 5_000);
  child.kill("SIGTERM");
  await exited;
  clearTimeout(forceKill);
}

async function main() {
  const serverPath = path.join(rootDir, "dist", "server", "node-build.mjs");
  await access(serverPath);
  const port = await availablePort();
  const child = spawn(process.execPath, [serverPath], {
    cwd: rootDir,
    env: { ...process.env, PORT: String(port), NODE_ENV: "production" },
    stdio: "pipe",
  });

  try {
    await waitUntilListening(child);
    const request = async (
      route: string,
      redirect: RequestRedirect = "manual",
    ) => {
      const response = await fetch(`http://127.0.0.1:${port}${route}`, {
        redirect,
      });
      return { response, body: await response.text() };
    };

    const home = await request("/");
    assert(home.response.status === 200, `/ returned ${home.response.status}`);
    assert(
      home.body.includes('data-prerendered="true"'),
      "/ is not prerendered",
    );
    assert(
      home.body.includes(
        `<link rel="canonical" href="https://dailyfreepredictions.hyper.co.ke/">`,
      ),
      "/ has the wrong canonical",
    );

    const aboutRedirect = await request("/about");
    assert(
      [301, 302, 307, 308].includes(aboutRedirect.response.status),
      `/about returned ${aboutRedirect.response.status} instead of a trailing-slash redirect`,
    );
    const about = await request("/about/");
    assert(
      about.response.status === 200,
      `/about/ returned ${about.response.status}`,
    );
    assert(
      about.body.includes("https://dailyfreepredictions.hyper.co.ke/about/"),
      "/about/ has the wrong canonical",
    );
    assert(
      about.body.includes("Sports insight built to be clear"),
      "/about/ lacks prerendered content",
    );

    const board = await request("/sports-prediction/");
    assert(
      board.response.status === 200,
      `Prediction board returned ${board.response.status}`,
    );
    assert(
      board.body.includes('data-prerendered="true"'),
      "Prediction board is not prerendered",
    );

    const removedMatch = await request(
      "/sports-prediction/123/?league=basketball%2Fnba",
    );
    assert(
      removedMatch.response.status === 404,
      `Removed match URL returned ${removedMatch.response.status}`,
    );
    assert(
      removedMatch.body.includes("noindex, nofollow"),
      "Removed match URL is not noindex",
    );
    assert(
      removedMatch.body.includes(">404</h1>"),
      "Removed match URL did not receive 404.html",
    );
    assert(
      !removedMatch.body.includes('rel="canonical"'),
      "Removed match URL has a conflicting canonical",
    );

    const missing = await request("/definitely-not-a-route");
    assert(
      missing.response.status === 404,
      `Unknown route returned ${missing.response.status}`,
    );
    assert(
      missing.body.includes("noindex, nofollow"),
      "Unknown route is not noindex",
    );
    assert(
      missing.body.includes(">404</h1>"),
      "Unknown route did not receive 404.html",
    );

    const diagnostics = await request("/diagnostics/");
    assert(
      diagnostics.response.status === 200,
      "Diagnostics route is unavailable",
    );
    assert(
      diagnostics.body.includes("noindex, nofollow"),
      "Diagnostics is not noindex",
    );

    const apiMissing = await request("/api/definitely-not-a-route");
    assert(
      apiMissing.response.status === 404,
      "Unknown API route did not return 404",
    );
    assert(
      apiMissing.body.includes("API endpoint not found"),
      "Unknown API route did not return JSON",
    );

    const image = await fetch(`http://127.0.0.1:${port}/og-image.jpg`);
    assert(image.status === 200, `OG image returned ${image.status}`);
    assert(
      image.headers.get("content-type")?.includes("image/jpeg"),
      "OG image has the wrong content type",
    );
    assert((await image.arrayBuffer()).byteLength > 1_000, "OG image is empty");

    console.log(
      "Production smoke test passed for static, removed-match, 404, API and image responses.",
    );
  } finally {
    await stop(child);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
