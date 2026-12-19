// npm run demo: opens the CRM with invented data and no login, on this PC only.
import { spawn } from "node:child_process";
spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-p", "3001", "-H", "127.0.0.1"],
  { stdio: "inherit", env: { ...process.env, CRM_DEMO: "1", DATABASE_URL: "" } });
