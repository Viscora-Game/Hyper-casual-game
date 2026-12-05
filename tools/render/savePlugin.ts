import type { Plugin } from 'vite';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve, relative, isAbsolute } from 'node:path';

/**
 * Yalnızca geliştirme sunucusunda: görsel üretim aracının (tools/render) ürettiği
 * PNG'leri public/assets/ altına yazar. Üretim derlemesine hiç girmez.
 */
export function renderSavePlugin(): Plugin {
  const outRoot = resolve(process.cwd(), 'public/assets');
  return {
    name: 'render-save',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__render/save', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end();
          return;
        }
        let body = '';
        req.on('data', (c) => (body += c));
        req.on('end', async () => {
          try {
            const { name, dataUrl } = JSON.parse(body) as { name: string; dataUrl: string };
            const target = resolve(outRoot, name);
            const rel = relative(outRoot, target);
            if (!/^[\w\-/]+\.png$/.test(name) || rel.startsWith('..') || isAbsolute(rel)) {
              throw new Error('geçersiz dosya adı');
            }
            const b64 = dataUrl.replace(/^data:image\/png;base64,/, '');
            await mkdir(dirname(target), { recursive: true });
            await writeFile(target, Buffer.from(b64, 'base64'));
            res.end(JSON.stringify({ ok: true, path: rel }));
          } catch (e) {
            res.statusCode = 400;
            res.end(JSON.stringify({ ok: false, error: String(e) }));
          }
        });
      });
    },
  };
}
