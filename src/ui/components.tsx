import { useEffect, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { STATUS_HELP, STATUS_LABEL, type Lang, type Status } from '../content/types';
import type { Buckets } from '../engine/progress';
import type { Strength } from '../engine/srs';

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'inverse' | 'onAccent'; full?: boolean };
export function Button({ variant = 'primary', full, className = '', ...rest }: BtnProps) {
  const styles = {
    primary: 'bg-accent text-on-accent',
    secondary: 'bg-surface text-ink border border-line',
    ghost: 'text-accent',
    danger: 'bg-surface text-bad border border-bad',
    inverse: 'bg-surface text-accent',
    onAccent: 'text-on-hero border border-on-hero/40',
  }[variant];
  return <button type="button" {...rest} className={`min-h-12 rounded-xl px-4 text-base font-semibold disabled:opacity-40 active:opacity-80 ${styles} ${full ? 'w-full' : ''} ${className}`} />;
}

export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <section className={`rounded-2xl border border-line bg-surface p-4 ${className}`}>{children}</section>
);
export const H1 = ({ children }: { children: ReactNode }) => <h1 className="mb-4 text-2xl font-bold tracking-tight">{children}</h1>;
export const H2 = ({ children }: { children: ReactNode }) => <h2 className="mb-2 mt-6 text-sm font-semibold uppercase tracking-wide text-muted">{children}</h2>;
export const Muted = ({ children, className = '' }: { children: ReactNode; className?: string }) => <p className={`text-sm leading-relaxed text-muted ${className}`}>{children}</p>;
export const Reo = ({ children, className = '' }: { children: ReactNode; className?: string }) => <span lang="mi" className={`reo ${className}`}>{children}</span>;

export function Row({ title, sub, right, onClick, lang }: { title: ReactNode; sub?: ReactNode; right?: ReactNode; onClick?: () => void; lang?: Lang }) {
  const inner = (
    <>
      <span className="min-w-0 flex-1">
        <span lang={lang} className="block font-medium">{title}</span>
        {sub && <span className="block text-sm text-muted">{sub}</span>}
      </span>
      {right}
      {onClick && <span aria-hidden className="text-muted">›</span>}
    </>
  );
  const cls = 'flex min-h-14 w-full items-center gap-3 border-b border-line px-4 py-2 text-left last:border-b-0';
  return onClick ? <button type="button" onClick={onClick} className={cls}>{inner}</button> : <div className={cls}>{inner}</div>;
}
export const List = ({ children }: { children: ReactNode }) => <div className="overflow-hidden rounded-2xl border border-line bg-surface">{children}</div>;

export function StatusBadge({ status, source }: { status: Status; source?: string }) {
  const tone = status === 'verified' ? 'bg-good-soft text-good' : status === 'cross-checked' ? 'bg-accent-soft text-accent' : 'bg-warn-soft text-warn';
  return (
    <details className="text-sm">
      <summary className={`inline-block cursor-pointer list-none rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{STATUS_LABEL[status]} ⓘ</summary>
      <p className="mt-2 text-muted">{STATUS_HELP[status]}</p>
      {source && <p className="mt-1 text-muted">Source: {source}</p>}
    </details>
  );
}

const DOT: Record<Strength, string> = { new: 'bg-line', learning: 'bg-warn', familiar: 'bg-accent opacity-60', strong: 'bg-accent' };
export const STRENGTH_LABEL: Record<Strength, string> = { new: 'Not started', learning: 'Learning', familiar: 'Familiar', strong: 'Strong' };
export const Dot = ({ s }: { s: Strength }) => <span title={STRENGTH_LABEL[s]} aria-label={STRENGTH_LABEL[s]} className={`inline-block h-2.5 w-2.5 rounded-full ${DOT[s]}`} />;

export function BucketBar({ label, b }: { label: string; b: Buckets }) {
  const seg = (n: number, cls: string) => (n ? <span className={cls} style={{ width: `${(n / b.total) * 100}%` }} /> : null);
  return (
    <div className="py-2">
      <div className="mb-1 flex justify-between text-sm"><span className="font-medium">{label}</span><span className="text-muted">{b.total - b.new} of {b.total} started</span></div>
      <div className="flex h-2.5 overflow-hidden rounded-full bg-line" role="img" aria-label={`${label}: ${b.strong} strong, ${b.familiar} familiar, ${b.learning} learning, ${b.new} not started`}>
        {seg(b.strong, 'bg-accent')}{seg(b.familiar, 'bg-accent opacity-60')}{seg(b.learning, 'bg-warn')}
      </div>
      <div className="mt-1 text-xs text-muted">{b.strong} strong · {b.familiar} familiar · {b.learning} learning</div>
    </div>
  );
}

const MACRONS = ['ā', 'ē', 'ī', 'ō', 'ū'];
/** True on phones and tablets, where an on-screen keyboard appears. */
export const isTouch = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
/** Props for a button that must not take focus away from a text field, so the phone keyboard stays up when it is tapped. */
export const keepFocus = {
  onPointerDown: (e: { preventDefault: () => void }) => e.preventDefault(),
  onMouseDown: (e: { preventDefault: () => void }) => e.preventDefault(),
};

/**
 * Text field with a macron key row for Māori answers.
 * On a phone, while the field has focus, the row docks directly above the keyboard, within thumb reach.
 * Tapping a key never moves focus, so the keyboard stays up.
 */
export function AnswerInput({ value, onChange, lang, long, readOnly, placeholder, label = 'Your answer', autoFocus = true }: { value: string; onChange: (v: string) => void; lang: Lang; long?: boolean; readOnly?: boolean; placeholder?: string; label?: string; autoFocus?: boolean }) {
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const caret = useRef<number | null>(null);
  const [focused, setFocused] = useState(false);
  const [pressed, setPressed] = useState('');
  const [top, setTop] = useState<number | null>(null);
  const showBar = lang === 'mi' && !readOnly;
  const docked = showBar && focused && isTouch();

  const insert = (ch: string) => {
    const el = ref.current;
    if (!el || readOnly) return;
    if (document.activeElement !== el) el.focus({ preventScroll: true });
    const v = el.value, s = el.selectionStart ?? v.length, e = el.selectionEnd ?? v.length;
    caret.current = s + ch.length;
    onChange(v.slice(0, s) + ch + v.slice(e));
    setPressed(ch);
    setTimeout(() => setPressed((p) => (p === ch ? '' : p)), 150);
  };
  // put the caret after the inserted letter once the new value is rendered
  useLayoutEffect(() => {
    if (caret.current == null || !ref.current) return;
    ref.current.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  }, [value]);

  // Cancel touches on the key row natively (React's touch listeners are passive), so iOS does not blur the field.
  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const stop = (e: TouchEvent) => { if (e.cancelable) e.preventDefault(); };
    el.addEventListener('touchstart', stop, { passive: false });
    el.addEventListener('touchend', stop, { passive: false });
    return () => { el.removeEventListener('touchstart', stop); el.removeEventListener('touchend', stop); };
  }, [showBar]);

  // While docked, follow the bottom edge of the visible area, i.e. the top of the keyboard.
  useEffect(() => {
    if (!docked) { setTop(null); return; }
    const vv = window.visualViewport;
    const update = () => setTop((vv ? vv.offsetTop + vv.height : window.innerHeight) - (bar.current?.offsetHeight ?? 0));
    update();
    vv?.addEventListener('resize', update);
    vv?.addEventListener('scroll', update);
    window.addEventListener('resize', update);
    return () => { vv?.removeEventListener('resize', update); vv?.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, [docked]);

  const common = {
    ref, value, readOnly, lang, placeholder, autoFocus, 'aria-label': label,
    autoCapitalize: 'none', autoCorrect: 'off', autoComplete: 'off', spellCheck: false, enterKeyHint: 'go' as const,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false),
    style: { scrollMarginBottom: docked ? 96 : undefined },
    className: 'w-full rounded-xl border border-line bg-surface px-4 py-3 text-lg outline-none focus:border-accent',
  };
  return (
    <div>
      {long
        ? <textarea {...common} rows={4} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} />
        : <input {...common} type="text" />}
      {showBar && (
        <>
          {/* keeps the space so nothing below jumps while the row is docked */}
          {docked && <div aria-hidden className="mt-2 h-12" />}
          <div ref={bar} role="group" aria-label="Macron vowels"
            className={docked
              ? 'fixed inset-x-0 top-0 z-50 border-t border-line bg-surface px-2 py-1.5 shadow-[0_-2px_8px_rgba(0,0,0,0.08)]'
              : 'mt-2'}
            style={docked ? { transform: `translateY(${top ?? 0}px)`, visibility: top == null ? 'hidden' : undefined, paddingLeft: 'max(8px, env(safe-area-inset-left))', paddingRight: 'max(8px, env(safe-area-inset-right))' } : undefined}>
            <div className="mx-auto flex max-w-xl gap-1.5">
              {MACRONS.map((ch) => (
                <button key={ch} type="button" tabIndex={-1} aria-label={`Insert ${ch}`} {...keepFocus}
                  onPointerDown={(e) => { e.preventDefault(); insert(ch); }}
                  onClick={(e) => { if (e.detail === 0) insert(ch); /* keyboard or assistive tech activation */ }}
                  className={`h-12 flex-1 touch-manipulation select-none rounded-lg border border-line text-xl font-medium ${pressed === ch ? 'bg-accent-soft' : 'bg-surface'}`}>{ch}</button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/** Small bar chart. Values are also given in the accessible label, so it is not colour- or sight-dependent. */
export function Bars({ values, labels, title, emphasise }: { values: number[]; labels: string[]; title: string; emphasise?: number }) {
  const max = Math.max(1, ...values);
  return (
    <div role="img" aria-label={`${title}: ${values.map((v, i) => `${labels[i]} ${v}`).join(', ')}`}>
      <div className="flex h-24 items-end gap-1.5">
        {values.map((v, i) => (
          <div key={i} className="flex h-full flex-1 flex-col items-center justify-end">
            {v > 0 && <span className="mb-0.5 text-[11px] tabular-nums text-muted">{v}</span>}
            <span className={`w-full rounded-t ${v ? (i === emphasise ? 'bg-accent' : 'bg-accent opacity-50') : 'bg-line'}`} style={{ height: v ? `${Math.max(6, (v / max) * 70)}%` : 2 }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1.5">{labels.map((l, i) => <span key={i} className={`flex-1 text-center text-[11px] ${i === emphasise ? 'font-semibold text-ink' : 'text-muted'}`}>{l}</span>)}</div>
    </div>
  );
}

export function Segmented<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={`min-h-11 rounded-xl border text-sm font-semibold ${value === o.value ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-surface'}`}>{o.label}</button>
      ))}
    </div>
  );
}
