import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { company, lead, leadServices } from '../config/content';
import { formatPhone, loadSmartCaptcha, submitLead } from '../lib/submitLead';

type Status = 'idle' | 'sending' | 'done';

const field =
  'w-full border-2 border-white/15 bg-graphite-950/70 px-4 py-3.5 text-[16px] text-white placeholder:text-graphite-400 outline-none transition-colors focus:border-hazard';
const labelCls = 'mb-1.5 block font-display text-[11px] uppercase tracking-[0.18em] text-graphite-300';

const CAPTCHA_ON = /^ysc1_/.test(lead.captchaSiteKey);
const RESEND_MS = 15_000;

/** Запасной вариант: показать текст заявки с кнопкой «Скопировать» и ссылкой на MAX */
function Fallback({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const ta = useRef<HTMLTextAreaElement>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      ta.current?.select();
      try {
        document.execCommand('copy');
        setCopied(true);
      } catch {
        /* пользователь скопирует вручную */
      }
    }
  };
  return (
    <div className="grid gap-3 border-2 border-dashed border-hazard/70 p-4" role="alert">
      <p className="text-sm text-white">Не удалось отправить автоматически. Скопируйте заявку и отправьте её нам в MAX или позвоните.</p>
      <textarea ref={ta} readOnly value={text} className={`${field} min-h-[110px] text-sm`} />
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={copy} className="bg-hazard px-5 py-2.5 font-display text-sm uppercase tracking-wider text-graphite-950">
          {copied ? 'Скопировано' : 'Скопировать'}
        </button>
        <a href={company.max} target="_blank" rel="noopener noreferrer" className="border border-white/40 px-5 py-2.5 font-display text-sm uppercase tracking-wider text-white hover:border-hazard">
          Открыть MAX
        </a>
        <a href={company.phoneHref} className="border border-white/40 px-5 py-2.5 font-display text-sm uppercase tracking-wider text-white hover:border-hazard">
          Позвонить
        </a>
      </div>
    </div>
  );
}

export function LeadForm() {
  const id = useId();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [service, setService] = useState(leadServices[0]);
  const [comment, setComment] = useState('');
  const [website, setWebsite] = useState(''); // ловушка для ботов
  const [agree, setAgree] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [message, setMessage] = useState('');
  const [fallbackText, setFallbackText] = useState('');

  const captchaBox = useRef<HTMLDivElement>(null);
  const widget = useRef<number | null>(null);
  const token = useRef('');
  const lastSend = useRef(0);
  const [captchaFailed, setCaptchaFailed] = useState(false);

  // Капча рендерится, только если задан публичный ключ ysc1_…
  useEffect(() => {
    if (!CAPTCHA_ON) return;
    let cancelled = false;
    loadSmartCaptcha().then((api) => {
      if (cancelled) return;
      if (!api || !captchaBox.current) return setCaptchaFailed(true);
      widget.current = api.render(captchaBox.current, {
        sitekey: lead.captchaSiteKey,
        hl: 'ru',
        callback: (t) => (token.current = t),
      });
    });
    return () => {
      cancelled = true;
      if (widget.current !== null) window.smartCaptcha?.destroy?.(widget.current);
      widget.current = null;
    };
  }, []);

  const resetCaptcha = () => {
    token.current = '';
    if (widget.current !== null) window.smartCaptcha?.reset(widget.current);
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage('');
    setFallbackText('');
    const nameT = name.trim();
    const digits = phone.replace(/\D/g, '');
    const errs = {
      name: nameT.length < 2 ? 'Укажите имя' : undefined,
      phone: digits.length < 11 ? 'Введите телефон полностью' : undefined,
    };
    setErrors(errs);
    if (errs.name || errs.phone) return;
    if (!agree) return setMessage('Нужно согласие на обработку персональных данных.');
    if (website) {
      setStatus('done');
      return;
    }

    const commentFull = [`Что нужно: ${service}`, comment.trim()].filter(Boolean).join('\n').slice(0, 500);
    const text = `Заявка с сайта\nИмя: ${nameT}\nТелефон: ${phone}\n${commentFull}`;

    if (CAPTCHA_ON && (captchaFailed || widget.current === null)) return setFallbackText(text);
    if (CAPTCHA_ON && !token.current) return setMessage('Подтвердите, что вы не робот, и отправьте заявку снова.');
    if (Date.now() - lastSend.current < RESEND_MS) return setMessage('Подождите несколько секунд перед повторной отправкой.');
    lastSend.current = Date.now();

    setStatus('sending');
    const res = await submitLead({ name: nameT, phone, comment: commentFull, website: '', consent: true, captchaToken: token.current });
    resetCaptcha();
    if (res === 'ok') {
      setStatus('done');
      return;
    }
    setStatus('idle');
    if (res === 'captcha') setMessage('Проверка «я не робот» не пройдена или устарела. Пройдите её ещё раз и отправьте заявку.');
    else setFallbackText(text);
  }

  if (status === 'done') {
    return (
      <div className="border-l-4 border-hazard bg-hazard/10 p-6" role="status">
        <p className="font-display text-2xl uppercase text-white">Заявка принята</p>
        <p className="mt-2 text-graphite-300">Перезвоним в течение рабочего дня{name.trim() ? `, ${name.trim()}` : ''}.</p>
      </div>
    );
  }

  return (
    <form className="grid gap-4" onSubmit={onSubmit} noValidate aria-label="Заявка на расчёт">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-name`} className={labelCls}>Имя</label>
          <input id={`${id}-name`} className={field} autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors.name} />
          {errors.name && <p className="mt-1 text-sm text-signal">{errors.name}</p>}
        </div>
        <div>
          <label htmlFor={`${id}-phone`} className={labelCls}>Телефон</label>
          <input
            id={`${id}-phone`}
            className={field}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={25}
            value={phone}
            onChange={(e) => setPhone(formatPhone(e.target.value))}
            placeholder="+7 (___) ___-__-__"
            aria-invalid={!!errors.phone}
          />
          {errors.phone && <p className="mt-1 text-sm text-signal">{errors.phone}</p>}
        </div>
      </div>
      <div>
        <label htmlFor={`${id}-svc`} className={labelCls}>Что нужно</label>
        <select
          id={`${id}-svc`}
          className={`${field} appearance-none bg-[length:12px] bg-[right_16px_center] bg-no-repeat`}
          value={service}
          onChange={(e) => setService(e.target.value)}
          style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%23FFC20E' stroke-width='2' fill='none'/%3E%3C/svg%3E\")" }}
        >
          {leadServices.map((s) => (
            <option key={s} value={s} className="bg-graphite-900">{s}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${id}-comment`} className={labelCls}>Комментарий</label>
        <textarea
          id={`${id}-comment`}
          className={`${field} min-h-[110px] resize-y`}
          maxLength={420}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Какие работы нужны, объём, место"
        />
      </div>

      {/* ловушка для ботов: человек это поле не видит */}
      <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden>
        <input name="website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>

      <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-graphite-300">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#ffc20e]" />
        <span>
          Я даю <a href="#agreement" className="text-white underline underline-offset-4 hover:text-hazard">согласие на обработку персональных данных</a> и ознакомлен(а) с{' '}
          <a href="#privacy" className="text-white underline underline-offset-4 hover:text-hazard">политикой конфиденциальности</a>
        </span>
      </label>

      {CAPTCHA_ON && <div ref={captchaBox} className="min-h-[100px]" />}

      <button
        type="submit"
        disabled={!agree || status === 'sending'}
        className="mt-1 bg-hazard px-6 py-4 font-display text-base font-semibold uppercase tracking-wider text-graphite-950 transition-colors hover:bg-[#ffd54a] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-hazard"
      >
        {status === 'sending' ? 'Отправляем…' : 'Отправить заявку'}
      </button>
      <div role="status" className="min-h-[1.25em] text-sm font-semibold text-white">{message}</div>
      {fallbackText && <Fallback text={fallbackText} />}
    </form>
  );
}
