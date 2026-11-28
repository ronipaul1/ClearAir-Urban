import fs from 'node:fs';
import path from 'node:path';

const targets = ['dist', 'server.js', 'coverage', 'playwright-report', 'test-results', '.nyc_output'];

for (const target of targets) {
  const fullPath = path.resolve(process.cwd(), target);
  if (fs.existsSync(fullPath)) {
    try {
      fs.rmSync(fullPath, { recursive: true, force: true });
      console.log(`Cleaned: ${target}`);
    } catch (err) {
      console.warn(`Could not clean ${target}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
}
