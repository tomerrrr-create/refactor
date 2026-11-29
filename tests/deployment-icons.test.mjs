import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildVercel } from '../tools/build-vercel.mjs';
import { pwaBuild } from '../tools/update-pwa-cache.mjs';

const root = new URL('../', import.meta.url);
const sandboxBranch = 'experiment/simulation-layout';
test('builds use distinct Work and Sandbox icons and retain production branding', async () => {
    const temp = await mkdtemp(path.join(tmpdir(), 'fyi-icons-'));
    try {
        const builds = {};
        for (const branch of ['main', 'work', sandboxBranch, 'another-branch', undefined]) {
            const directory = path.join(temp, branch || 'unknown');
            builds[branch || 'unknown'] = await buildVercel({ branch, outputDirectory: directory });
            const manifest = JSON.parse(await readFile(path.join(directory, 'manifest.webmanifest'), 'utf8'));
            const html = await readFile(path.join(directory, 'index.html'), 'utf8');
            const work = branch === 'work';
            const sandbox = branch === sandboxBranch;
            const name = work ? 'FYI Work' : sandbox ? 'FYI Sandbox' : 'FYI';
            assert.equal(manifest.name, name);
            assert.equal(manifest.short_name, name);
            assert.equal(manifest.start_url, './'); assert.equal(manifest.id, './');
            if (work) {
                assert.deepEqual(manifest.icons, [{ src: 'icons/fyi-social-preview.png', sizes: '774x774', type: 'image/png', purpose: 'any' }]);
                assert.match(html, /apple-touch-icon" sizes="774x774" href="icons\/fyi-social-preview.png"/);
                assert.match(html, /apple-mobile-web-app-title" content="FYI Work"/);
                assert.match(html, /<title>FYI Work<\/title>/);
            } else if (sandbox) {
                assert.equal(builds[branch].variant, 'sandbox');
                assert.deepEqual(manifest.icons, [
                    { src: 'icons/fyi-sandbox-orbit-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
                    { src: 'icons/fyi-sandbox-orbit-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
                ]);
                assert.match(html, /apple-touch-icon" sizes="180x180" href="icons\/fyi-sandbox-orbit-180.png"/);
                assert.match(html, /rel="icon" type="image\/png" sizes="32x32" href="icons\/fyi-sandbox-orbit-32.png"/);
                assert.match(html, /apple-mobile-web-app-title" content="FYI Sandbox"/);
                assert.match(html, /<title>FYI Sandbox<\/title>/);
                for (const size of [32, 180, 192, 512]) {
                    const png = await readFile(path.join(directory, `icons/fyi-sandbox-orbit-${size}.png`));
                    assert.equal(png.readUInt32BE(16), size);
                    assert.equal(png.readUInt32BE(20), size);
                }
            } else {
                assert.equal(html, await readFile(new URL('index.html', root), 'utf8'));
                assert.equal(await readFile(path.join(directory, 'manifest.webmanifest'), 'utf8'), await readFile(new URL('manifest.webmanifest', root), 'utf8'));
            }
            const built = await pwaBuild(directory);
            assert.equal(await readFile(path.join(directory, 'service-worker.js'), 'utf8'), built.worker);
            for (const asset of built.assets.filter(asset => /\.js$|\.png$|\.css$/.test(asset))) {
                assert.deepEqual(await readFile(path.join(directory, asset)), await readFile(new URL(asset, root)));
            }
            // Sharing metadata must stay identical to production, even in Work.
            const social = text => text.match(/<meta[^>]+(?:og:|twitter:)[^>]+>/g);
            assert.deepEqual(social(html), social(await readFile(new URL('index.html', root), 'utf8')));
        }
        assert.equal(new Set([builds.work.version, builds.main.version, builds[sandboxBranch].version]).size, 3);
        assert.equal(builds.main.version, builds['another-branch'].version);
        assert.equal(builds.main.version, builds.unknown.version);
        const repeated = await buildVercel({ branch: 'work', outputDirectory: builds.work.outputDirectory });
        assert.equal(repeated.version, builds.work.version);
    } finally { await rm(temp, { recursive: true, force: true }); }
});
