/**
 * Build the static site for hosting.
 *
 * Copies only what the game needs at run time into dist/. The tests,
 * tools, documentation and the Node dependencies are not published.
 */
import { cpSync, mkdirSync, rmSync } from 'node:fs';

const OUT = 'dist';
const ENTRIES = ['index.html', 'styles.css', 'src', 'public'];

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const entry of ENTRIES) {
  cpSync(entry, `${OUT}/${entry}`, { recursive: true });
}
console.log(`Built ${OUT} from ${ENTRIES.join(', ')}`);
