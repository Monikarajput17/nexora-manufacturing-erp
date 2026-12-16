import { parseEnv } from './env.js';

try {
  const cfg = parseEnv(process.env);
  console.log(
    `[env-check] OK (nodeEnv=${cfg.nodeEnv}, port=${cfg.port}, demoLogin=${cfg.enableDemoLogin})`,
  );
  process.exit(0);
} catch (err) {
  console.error(`[env-check] FAILED: ${err.message}`);
  process.exit(1);
}
