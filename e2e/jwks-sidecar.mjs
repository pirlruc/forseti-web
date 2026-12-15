/** Ephemeral RSA-2048 JWKS and OIDC token minting sidecar for E2E tests only. */

import { createSign, generateKeyPairSync, randomUUID } from "node:crypto";
import { createServer } from "node:http";

const PORT = Number(process.env.PORT ?? "9000");
const KID = "forseti-e2e-key-1";
const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const publicJwk = {
  ...publicKey.export({ format: "jwk" }),
  kid: KID,
  alg: "RS256",
  use: "sig",
};

function b64url(input) {
  return Buffer.from(input)
    .toString("base64")
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

function signJwt(payload) {
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT", kid: KID }));
  const body = b64url(JSON.stringify(payload));
  const signingInput = `${header}.${body}`;
  const signer = createSign("RSA-SHA256");
  signer.update(signingInput);
  const sig = b64url(signer.sign(privateKey));
  return `${signingInput}.${sig}`;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://127.0.0.1:${String(PORT)}`);
  if (req.method === "GET" && url.pathname === "/healthz") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ status: "ok" }));
    return;
  }
  if (req.method === "GET" && url.pathname === "/.well-known/jwks") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ keys: [publicJwk] }));
    return;
  }
  if (req.method === "POST" && url.pathname === "/mint") {
    const raw = await readBody(req);
    const input = raw === "" ? {} : JSON.parse(raw);
    const now = Math.floor(Date.now() / 1000);
    const repository = input.repository ?? "pirlruc/demo-consumer";
    const owner = repository.split("/")[0];
    const ref = input.ref ?? "refs/tags/v0.1.0";
    const claims = {
      iss: "https://token.actions.githubusercontent.com",
      aud: input.aud ?? "http://127.0.0.1:8090",
      sub: `repo:${repository}:ref:${ref}`,
      repository,
      repository_id: String(input.repository_id ?? "555001"),
      repository_owner: owner,
      ref,
      ref_type: input.ref_type ?? "tag",
      sha: input.sha ?? "a".repeat(40),
      run_id: String(input.run_id ?? "1001"),
      run_attempt: String(input.run_attempt ?? "1"),
      job_workflow_ref:
        input.job_workflow_ref ?? `${repository}/.github/workflows/release.yml@${ref}`,
      jti: input.jti ?? randomUUID(),
      iat: now,
      nbf: now,
      exp: now + 300,
    };
    const token = signJwt(claims);
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ value: token, token }));
    return;
  }
  res.writeHead(404, { "content-type": "application/json" });
  res.end(JSON.stringify({ error: "not_found" }));
});

server.listen(PORT, "0.0.0.0", () => {
  process.stdout.write(`jwks sidecar listening on :${String(PORT)}\n`);
});
