// Writes public/batterypass-demo-qr.png. Run: node scripts/generate-qr.mjs
// The URL comes from the demo pass, so QR code and page cannot drift apart.
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import QRCode from "qrcode";

const root = new URL("../", import.meta.url);
const pass = JSON.parse(
  await readFile(new URL("data/batterypass-demo.json", root), "utf8"),
);
const url = pass.mandatory.uniqueProductIdentifier;
const target = fileURLToPath(new URL("public/batterypass-demo-qr.png", root));

await QRCode.toFile(target, url, { errorCorrectionLevel: "M", margin: 4, width: 600 });
console.log(`${target}: ${url}`);
