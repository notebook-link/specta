import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Reconstruct __dirname for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// JupyterLab's light and dark themes, bundled as text for the HTML page
const copyJupyterLabThemes = async () => {
  const projectRoot = path.resolve(__dirname, '..');
  const targetDir = path.join(projectRoot, 'style/themes');
  await fs.promises.mkdir(targetDir, { recursive: true });

  for (const name of ['light', 'dark']) {
    const sourceDir = path.join(
      projectRoot,
      `node_modules/@jupyterlab/theme-${name}-extension/style`
    );
    const variables = await fs.promises.readFile(
      path.join(sourceDir, 'variables.css'),
      'utf8'
    );
    // theme.css imports variables.css, put in front of it instead
    const theme = await fs.promises.readFile(
      path.join(sourceDir, 'theme.css'),
      'utf8'
    );
    await fs.promises.writeFile(
      path.join(targetDir, `${name}.raw.css`),
      `${variables}\n${theme.replace("@import './variables.css';", '')}`
    );
  }
};

// Run the function
copyJupyterLabThemes().catch(console.error);
