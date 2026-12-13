import { lead } from '../config/content';

/**
 * Формат, который принимает Cloudflare Worker (worker.js): name, phone, comment, website, consent, captchaToken.
 * Поле «Что нужно» и объём складываем в comment, чтобы не менять worker.
 */
export interface LeadPayload {
  name: string;
  phone: string;
  comment: string;
  website: string;
  consent: true;
  captchaToken: string;
}

export type SubmitResult = 'ok' | 'captcha' | 'failed';

export async function submitLead(data: LeadPayload): Promise<SubmitResult> {
  try {
    const r = await fetch(lead.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (r.status === 403) return 'captcha';
    return r.ok ? 'ok' : 'failed';
  } catch {
    return 'failed';
  }
}

/** +7 (999) 123-45-67 */
export function formatPhone(raw: string) {
  let d = raw.replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('8')) d = '7' + d.slice(1);
  if (!d.startsWith('7')) d = '7' + d;
  d = d.slice(0, 11);
  const p = [d.slice(1, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)];
  let out = '+7';
  if (p[0]) out += ` (${p[0]}`;
  if (p[0].length === 3) out += ')';
  if (p[1]) out += ` ${p[1]}`;
  if (p[2]) out += `-${p[2]}`;
  if (p[3]) out += `-${p[3]}`;
  return out;
}

// ------------------------------------------------------------------
// Яндекс SmartCaptcha
// ------------------------------------------------------------------

interface SmartCaptchaApi {
  render: (el: HTMLElement, opts: { sitekey: string; hl?: string; callback?: (token: string) => void }) => number;
  reset: (id?: number) => void;
  destroy?: (id?: number) => void;
}

declare global {
  interface Window {
    smartCaptcha?: SmartCaptchaApi;
  }
}

let loading: Promise<SmartCaptchaApi | null> | null = null;

/** Загружает скрипт капчи один раз. null — если не удалось (заблокировано сетью). */
export function loadSmartCaptcha(): Promise<SmartCaptchaApi | null> {
  if (window.smartCaptcha) return Promise.resolve(window.smartCaptcha);
  if (loading) return loading;
  loading = new Promise((resolve) => {
    // «расширенный» способ подключения: render=onload + колбэк, как в прежней версии сайта
    const w = window as unknown as Record<string, unknown>;
    w.__onSmartCaptchaLoad = () => resolve(window.smartCaptcha ?? null);
    const s = document.createElement('script');
    s.src = 'https://smartcaptcha.cloud.yandex.ru/captcha.js?render=onload&onload=__onSmartCaptchaLoad';
    s.async = true;
    s.onerror = () => {
      loading = null;
      resolve(null);
    };
    document.head.appendChild(s);
  });
  return loading;
}
