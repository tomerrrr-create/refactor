import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pwaBuild } from './update-pwa-cache.mjs';
import { buildStudio } from './build-studio.mjs';
import { CIRCULAR_GRADIENT_ORDERS_FILE, writeCircularGradientOrders } from './generate-circular-gradient-orders.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

// Branch identity is resolved once at build time, never in the browser.
// The checked-in app remains the production version for GitHub Pages.
export async function buildVercel({ branch = process.env.VERCEL_GIT_COMMIT_REF,
    outputDirectory = path.join(root, 'dist') } = {}) {
    const variant = branch === 'work' ? 'work' : branch === 'experiment/simulation-layout' ? 'sandbox' : 'main';
    const source = await pwaBuild();
    await rm(outputDirectory, { recursive: true, force: true });
    await mkdir(outputDirectory, { recursive: true });
    const files = new Set(source.assets.map(asset => asset === './' ? 'index.html' : asset));
    files.add('service-worker.js');
    for (const file of files) {
        const target = path.join(outputDirectory, file);
        await mkdir(path.dirname(target), { recursive: true });
        await copyFile(path.join(root, file), target);
    }
    await writeCircularGradientOrders(path.join(outputDirectory, CIRCULAR_GRADIENT_ORDERS_FILE));
    if (variant !== 'main') {
        const workIcon = 'icons/fyi-social-preview.png';
        const orbitIcon = size => `icons/fyi-sandbox-orbit-${size}.png`;
        const name = variant === 'work' ? 'FYI Work' : 'FYI Sandbox';
        let icons, touchIcon, favicon;
        if (variant === 'work') {
            const png = await readFile(path.join(outputDirectory, workIcon));
            const sizes = `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
            icons = [{ src: workIcon, sizes, type: 'image/png', purpose: 'any' }];
            touchIcon = favicon = { src: workIcon, sizes };
        } else {
            icons = [192, 512].map(size => ({
                src: orbitIcon(size), sizes: `${size}x${size}`, type: 'image/png',
                purpose: size === 512 ? 'any maskable' : 'any'
            }));
            touchIcon = { src: orbitIcon(180), sizes: '180x180' };
            favicon = { src: orbitIcon(32), sizes: '32x32' };
        }
        const manifestPath = path.join(outputDirectory, 'manifest.webmanifest');
        const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
        manifest.name = manifest.short_name = name;
        manifest.icons = icons;
        await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
        const htmlPath = path.join(outputDirectory, 'index.html');
        let html = await readFile(htmlPath, 'utf8');
        html = html.replace('<title>Follow Your Intuition</title>', `<title>${name}</title>`)
            .replace('name="apple-mobile-web-app-title" content="FYI"', `name="apple-mobile-web-app-title" content="${name}"`)
            .replace(/<link rel="apple-touch-icon"[^>]*>/, `<link rel="apple-touch-icon" sizes="${touchIcon.sizes}" href="${touchIcon.src}">`)
            .replace(/<link rel="icon"[^>]*>/, `<link rel="icon" type="image/png" sizes="${favicon.sizes}" href="${favicon.src}">`);
        await writeFile(htmlPath, html);
    }
    await buildStudio({ outputDirectory:path.join(outputDirectory,'studio') });
    const built = await pwaBuild(outputDirectory);
    await writeFile(path.join(outputDirectory, 'service-worker.js'), built.worker);
    return { variant, branch: branch || 'unspecified', version: built.version, outputDirectory };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const result = await buildVercel();
    console.log(`FYI build: branch=${result.branch}; icon=${result.variant}; PWA=${result.version}`);
}
