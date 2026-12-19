import { describe, it, expect, vi } from 'vitest';
import { appScheme, appDeepLink, openInApp, publicContentUrl, OPEN_APP_FALLBACK_MS } from '../src/lib/appLinks';

const ID = '27fa8152-be89-42f6-82f2-dbc2cd6730fe';

describe('liens vers l’app', () => {
  it('scheme de prod par défaut, scheme de dev si configuré', () => {
    expect(appScheme(undefined)).toBe('actuworld');
    expect(appScheme('actuworlddev')).toBe('actuworlddev');
    expect(appScheme('actuworlddev://')).toBe('actuworlddev');
    expect(appScheme('javascript:alert(1)')).toBe('actuworld');
  });

  it('construit le lien de l’écran article et l’adresse publique', () => {
    expect(appDeepLink(`journal/${ID}`, 'actuworld')).toBe(`actuworld://journal/${ID}`);
    expect(appDeepLink(`/journal/${ID}`, 'actuworlddev')).toBe(`actuworlddev://journal/${ID}`);
    expect(publicContentUrl(`journal/${ID}`)).toBe(`https://actuworld.fr/journal/${ID}`);
  });
});

function fakeEnv(hiddenAfterOpen: boolean) {
  let timer: (() => void) | null = null;
  const listeners: Array<() => void> = [];
  const env = {
    location: { href: 'https://site/articles/x' },
    document: {
      hidden: false,
      addEventListener: (_: string, cb: () => void) => listeners.push(cb),
      removeEventListener: vi.fn(),
    },
    setTimeout: (cb: () => void, ms: number) => {
      expect(ms).toBe(OPEN_APP_FALLBACK_MS);
      timer = cb;
    },
  };
  return {
    env: env as unknown as Parameters<typeof openInApp>[2],
    appOpens() {
      if (hiddenAfterOpen) {
        env.document.hidden = true;
        listeners.forEach((l) => l());
      }
    },
    tick: () => timer?.(),
  };
}

describe('openInApp', () => {
  it('app installée : la page passe en arrière-plan, pas de détour par le store', () => {
    const f = fakeEnv(true);
    openInApp(`journal/${ID}`, 'https://store/app', f.env);
    expect(f.env.location.href).toMatch(/:\/\/journal\//);
    f.appOpens();
    f.tick();
    expect(f.env.location.href).toMatch(/:\/\/journal\//);
  });

  it('app absente : la page reste visible, on part vers le store', () => {
    const f = fakeEnv(false);
    openInApp(`journal/${ID}`, 'https://store/app', f.env);
    f.appOpens();
    f.tick();
    expect(f.env.location.href).toBe('https://store/app');
  });
});
