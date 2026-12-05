import tr from '../locales/tr.json';
import en from '../locales/en.json';
import { save, type Lang } from './save';

/**
 * Altyazı ve arayüz metinleri. Yeni bir altyazı dili eklemek için
 * locales/ altına bir JSON koyup DICTS'e eklemek yeterli.
 * Seslendirme yalnızca İngilizce; diğer diller altyazıyla gelir.
 */
const DICTS: Record<Lang, unknown> = { tr, en };
export const LANGS: Lang[] = ['tr', 'en'];

type Listener = (lang: Lang) => void;
const listeners = new Set<Listener>();

function detect(): Lang {
  const saved = save.get().lang;
  if (saved) return saved;
  const nav = (navigator.language || 'en').toLowerCase();
  return nav.startsWith('tr') ? 'tr' : 'en';
}

let current: Lang = detect();

function lookup(dict: unknown, key: string): string | undefined {
  let node: unknown = dict;
  for (const part of key.split('.')) {
    if (node && typeof node === 'object' && part in node) {
      node = (node as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof node === 'string' ? node : undefined;
}

export function t(key: string, vars?: Record<string, string | number>): string {
  let text = lookup(DICTS[current], key) ?? lookup(DICTS.en, key) ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) text = text.split(`{${k}}`).join(String(v));
  }
  return text;
}

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang): void {
  if (lang === current) return;
  current = lang;
  document.documentElement.lang = lang;
  save.update((d) => (d.lang = lang));
  listeners.forEach((l) => l(lang));
}

/** Dil değişince yeniden çizilmesi gereken sahneler abone olur; dönen fonksiyon aboneliği kaldırır. */
export function onLangChange(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
