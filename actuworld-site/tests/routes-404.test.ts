import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import { STATIC_PRERENDER_ROUTES } from '../src/lib/prerenderRoutes';

// nginx ne renvoie plus l'app pour une adresse inconnue (vraie 404). Une route
// ajoutée à App.tsx doit donc être pré-rendue, servie par une location dédiée,
// ou couverte par la liste SPA de nginx.conf : sinon elle répond 404 en prod.

const root = resolve(__dirname, '..');
const app = readFileSync(resolve(root, 'src/App.tsx'), 'utf8');
const nginx = readFileSync(resolve(root, 'nginx.conf'), 'utf8');

const appRoutes = [...app.matchAll(/<Route path="([^"]+)"/g)].map((m) => m[1]).filter((p) => p !== '*');

/** Préfixes des locations nginx qui renvoient l'app ou une page à elles. */
const nginxPrefixes = [...nginx.matchAll(/location ~ \^\/\(([a-z|-]+)\)/g)].flatMap((m) => m[1].split('|'));

function coveredByNginx(path: string): boolean {
  const first = path.split('/')[1];
  return nginxPrefixes.includes(first);
}

describe('routes de l’app et 404 nginx', () => {
  it('lit bien les routes et la liste nginx', () => {
    expect(appRoutes.length).toBeGreaterThan(30);
    expect(nginxPrefixes).toEqual(expect.arrayContaining(['articles', 'pro', 'studio', 'post', 'journal', 'telecharger']));
  });

  it.each(appRoutes)('%s est pré-rendue ou servie par nginx', (path) => {
    expect(STATIC_PRERENDER_ROUTES.includes(path) || coveredByNginx(path)).toBe(true);
  });

  it('les adresses inconnues finissent en 404', () => {
    expect(nginx).toMatch(/location \/ \{\s*try_files \$uri \$uri\/index\.html =404;/);
    expect(nginx).toContain('error_page 404 /404/index.html;');
  });
});
