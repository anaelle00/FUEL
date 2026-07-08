// Convertit les SVG en PNG pour les icônes et le splash screen.
// Nécessite sharp : npm install --save-dev sharp
// Usage : node scripts/convert-icons.js

const sharp = require('sharp');
const path  = require('path');

const ROOT = path.join(__dirname, '..');

async function run() {
  // Icône iOS : fuel-icon-ios.svg → assets/images/icon.png (1024×1024)
  await sharp(path.join(ROOT, 'assets/fuel-icon-ios.svg'))
    .resize(1024, 1024)
    .png()
    .toFile(path.join(ROOT, 'assets/images/icon.png'));
  console.log('✓ assets/images/icon.png');

  // Foreground Android : fuel-foreground.svg → assets/images/adaptive-icon.png
  // Le fond sera fourni via backgroundColor dans app.json, le PNG reste transparent.
  await sharp(path.join(ROOT, 'assets/fuel-foreground.svg'))
    .resize(1024, 1024)
    .png()
    .toFile(path.join(ROOT, 'assets/images/adaptive-icon.png'));
  console.log('✓ assets/images/adaptive-icon.png');

  // Splash : même logo foreground, 512×512 transparent (le fond vient de app.json)
  await sharp(path.join(ROOT, 'assets/fuel-foreground.svg'))
    .resize(512, 512)
    .png()
    .toFile(path.join(ROOT, 'assets/images/splash-icon.png'));
  console.log('✓ assets/images/splash-icon.png');

  console.log('\nConversion terminée. Lance npx expo start --clear pour recharger les assets.');
}

run().catch((err) => {
  console.error('Erreur :', err.message);
  process.exit(1);
});
