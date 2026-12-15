import "dotenv/config";
import { createApp } from "./app.js";

const nodeMajorVersion = Number(process.versions.node.split(".")[0]);
if (nodeMajorVersion < 24) {
  throw new Error("The Puter.js backend requires Node.js 24 or later.");
}

const port = Number(process.env.PORT || 3001);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}

createApp().listen(port, "127.0.0.1", () => {
  console.log(`Toki Moki API listening on http://127.0.0.1:${port}`);
});
