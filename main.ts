import { buildDossier, DossierError, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, GAME_PATH_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';
import * as fs from 'node:fs';
import * as path from 'node:path';

const __dirname = path.dirname(new URL(import.meta.url).pathname);
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

try {
  fs.mkdirSync(outputDir, { recursive: true });
  const gameSrc = path.join(__dirname, 'game');
  const gameDest = path.join(outputDir, 'game');
  fs.cpSync(gameSrc, gameDest, { recursive: true });

  const screenshotsSrc = path.join(__dirname, 'screenshots');
  const screenshotsDest = path.join(outputDir, 'screenshots');
  if (fs.existsSync(screenshotsSrc)) {
    fs.mkdirSync(screenshotsDest, { recursive: true });
    fs.cpSync(screenshotsSrc, screenshotsDest, { recursive: true });
  }

  const caps: DossierCaps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: GAME_PATH_MAX_BYTES
  };

  const dossierBytes = buildDossier(outputDir, caps);
  fs.writeFileSync(path.join(outputDir, 'dossier.json'), dossierBytes);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(err.message);
    process.exit(1);
  }
  throw err;
}
