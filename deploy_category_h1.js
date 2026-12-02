const { NodeSSH } = require('node-ssh');
const https = require('https');
const fs = require('fs');
const path = require('path');

const ssh = new NodeSSH();

function fetchUrl(url) {
  return new Promise((resolve) => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) NivaranSeoVerifier/1.0' } }, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        resolve({ statusCode: res.statusCode, headers: res.headers, body: data });
      });
    }).on('error', (err) => {
      resolve({ error: err.message, statusCode: 500 });
    });
  });
}

const filesToUpload = [
  'src/utils/categoryContent.ts',
  'src/components/shop/ShopPage.tsx',
];

async function main() {
  console.log('=== STEP 1: Connecting to Production VPS ===');
  await ssh.connect({
    host: '198.38.84.179',
    username: 'root',
    password: 'KP7ZFg9zlsLYpj4L',
    readyTimeout: 30000
  });
  console.log('✓ SSH Connected');

  const remoteDir = '/var/www/nivaran';

  console.log('\n=== STEP 2: Uploading Modified Files ===');
  for (const relPath of filesToUpload) {
    const localPath = path.resolve(__dirname, relPath);
    if (!fs.existsSync(localPath)) {
      console.warn(`Local file does not exist: ${localPath}`);
      continue;
    }
    const remotePath = `${remoteDir}/${relPath.replace(/\\/g, '/')}`;
    const remoteParent = path.dirname(remotePath).replace(/\\/g, '/');
    await ssh.execCommand(`mkdir -p "${remoteParent}"`);
    await ssh.putFile(localPath, remotePath);
    console.log(`✓ Uploaded: ${relPath}`);
  }

  console.log('\n=== STEP 3: Building Frontend on VPS ===');
  const buildResult = await ssh.execCommand(`
    cd ${remoteDir}
    npm run build
    cp -f public/sitemap.xml dist/sitemap.xml 2>/dev/null || true
    cp -f public/robots.txt dist/robots.txt 2>/dev/null || true
  `);
  console.log(buildResult.stdout);
  if (buildResult.stderr) console.log('Build warnings:', buildResult.stderr);

  console.log('\n=== STEP 4: Reloading Nginx ===');
  const reloadResult = await ssh.execCommand(`systemctl reload nginx || systemctl restart nginx`);
  if (reloadResult.stderr) console.log('Nginx stderr:', reloadResult.stderr);
  console.log('✓ Nginx reloaded');

  ssh.dispose();
  await new Promise(r => setTimeout(r, 3000));

  console.log('\n=== STEP 5: Live Verification (Category Pages & Existing SEO) ===');
  const urlsToCheck = [
    'https://nivaranupcyclers.com/products/aasan',
    'https://nivaranupcyclers.com/products/bags',
    'https://nivaranupcyclers.com/products/bamboo-products',
    'https://nivaranupcyclers.com/products/bandhanvar',
    'https://nivaranupcyclers.com/products/clothing-accessories',
    'https://nivaranupcyclers.com/products/eco-friendly-gifts',
    'https://nivaranupcyclers.com/robots.txt',
    'https://nivaranupcyclers.com/sitemap.xml',
    'https://nivaranupcyclers.com/api/page-seo',
    'https://nivaranupcyclers.com/DEL/eco-friendly-corporate-gifts',
  ];

  for (const u of urlsToCheck) {
    const res = await fetchUrl(u);
    console.log(`[${res.statusCode}] ${u}`);
  }

  console.log('\n=== DEPLOYMENT & VERIFICATION COMPLETE ===');
}

main().catch((err) => {
  console.error('Deployment error:', err);
  process.exit(1);
});
