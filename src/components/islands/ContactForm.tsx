import * as React from 'react';
import { toast, Toaster } from 'sonner';
import { contactSchema, type ContactPayload } from '../../lib/contact/schema.ts';
import type { Locale, Ui } from '../../lib/i18n/index.ts';
import { Button } from '../ui/button.tsx';
import { SendIcon } from '../ui/SendIcon.tsx';
import { Spinner } from '../ui/Spinner.tsx';
import { Input } from '../ui/input.tsx';
import { Label } from '../ui/label.tsx';
import { Textarea } from '../ui/textarea.tsx';

type Labels = Ui['form'];

type TurnstileApi = {
	render: (
		el: HTMLElement,
		options: {
			sitekey: string;
			callback: (token: string) => void;
			'expired-callback'?: () => void;
			'error-callback'?: () => void;
		},
	) => string;
	reset: (widgetId: string) => void;
	remove: (widgetId: string) => void;
};

declare global {
	interface Window {
		turnstile?: TurnstileApi;
	}
}

type Field = 'name' | 'email' | 'message';
type ErrorKey = Field | 'turnstileToken';
type Errors = Partial<Record<ErrorKey, string>>;
type Status = 'idle' | 'sending' | 'sent';

// Sonner reads these variables. Mapping them to the theme keeps toasts right in dark and light.
const TOASTER_STYLE = {
	'--normal-bg': 'var(--surface)',
	'--normal-bg-hover': 'var(--bg)',
	'--normal-text': 'var(--fg)',
	'--normal-border': 'var(--border)',
	'--normal-border-hover': 'var(--border)',
} as React.CSSProperties;

const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const FIELD_ORDER: ErrorKey[] = ['name', 'email', 'message', 'turnstileToken'];

// The script is added once per page load. ClientRouter navigations reuse it.
let turnstileLoad: Promise<void> | undefined;
function loadTurnstile(): Promise<void> {
	if (window.turnstile) return Promise.resolve();
	if (turnstileLoad) return turnstileLoad;
	const { promise, resolve, reject } = Promise.withResolvers<void>();
	const script = document.createElement('script');
	script.src = TURNSTILE_SRC;
	script.async = true;
	script.onload = () => resolve();
	script.onerror = () => {
		turnstileLoad = undefined;
		reject(new Error('turnstile script failed to load'));
	};
	document.head.append(script);
	turnstileLoad = promise;
	return promise;
}

function messageFor(key: ErrorKey, issue: { code: string }, labels: Labels): string {
	if (key === 'email') return labels.invalidEmail;
	if (key === 'turnstileToken') return labels.verify;
	if (key === 'message' && issue.code === 'too_small') return labels.messageShort;
	if (issue.code === 'too_big') return labels.tooLong;
	return labels.required;
}

type Props = { labels: Labels; locale: Locale; siteKey: string };

export default function ContactForm({ labels, locale, siteKey }: Props) {
	const formId = React.useId();
	const [values, setValues] = React.useState({ name: '', email: '', message: '', website: '' });
	const [token, setToken] = React.useState('');
	const [errors, setErrors] = React.useState<Errors>({});
	const [status, setStatus] = React.useState<Status>('idle');

	const refs = {
		name: React.useRef<HTMLInputElement>(null),
		email: React.useRef<HTMLInputElement>(null),
		message: React.useRef<HTMLTextAreaElement>(null),
		turnstileToken: React.useRef<HTMLDivElement>(null),
	} satisfies Record<ErrorKey, React.RefObject<HTMLElement | null>>;
	const widgetRef = refs.turnstileToken;
	const widgetId = React.useRef<string | null>(null);

	React.useEffect(() => {
		let cancelled = false;
		loadTurnstile()
			.then(() => {
				if (cancelled || !widgetRef.current || !window.turnstile) return;
				widgetId.current = window.turnstile.render(widgetRef.current, {
					sitekey: siteKey,
					callback: (value) => setToken(value),
					'expired-callback': () => setToken(''),
					'error-callback': () => setToken(''),
				});
			})
			.catch(() => setErrors((prev) => ({ ...prev, turnstileToken: labels.verify })));
		return () => {
			cancelled = true;
			if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
			widgetId.current = null;
		};
	}, [siteKey, labels.verify]);

	const update =
		(key: keyof typeof values) =>
		(event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
			setValues((prev) => ({ ...prev, [key]: event.target.value }));

	function resetWidget() {
		// Turnstile tokens are single use.
		setToken('');
		if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
	}

	async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (status === 'sending') return;

		const parsed = contactSchema.safeParse({ ...values, locale, turnstileToken: token });
		if (!parsed.success) {
			const next: Errors = {};
			for (const issue of parsed.error.issues) {
				const key = issue.path[0] as ErrorKey;
				if (FIELD_ORDER.includes(key) && !next[key]) next[key] = messageFor(key, issue, labels);
			}
			setErrors(next);
			setStatus('idle');
			const first = FIELD_ORDER.find((key) => next[key]);
			if (first) refs[first].current?.focus();
			return;
		}

		setErrors({});
		setStatus('sending');
		toast.dismiss();
		const payload: ContactPayload = parsed.data;
		try {
			const res = await fetch('/api/contact', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(payload),
			});
			const body = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
			if (res.ok && body?.ok) {
				setValues({ name: '', email: '', message: '', website: '' });
				setStatus('sent');
			} else {
				toast.error(body?.error === 'verification' ? labels.verify : labels.error);
				setStatus('idle');
			}
		} catch {
			toast.error(labels.error);
			setStatus('idle');
		} finally {
			resetWidget();
		}
	}

	const describe = (key: ErrorKey) => (errors[key] ? `${formId}-${key}-error` : undefined);
	const sending = status === 'sending';

	const cell =
		'flex flex-col gap-3 border-b border-border p-6 md:p-8 focus-within:ring-2 focus-within:ring-inset focus-within:ring-ring';
	// Controls sit flat inside a cell; the cell's focus-within ring is the visible focus indicator.
	const flat =
		'h-auto rounded-none border-0 bg-transparent px-0 py-0 shadow-none focus-visible:ring-0 dark:bg-transparent';

	return (
		<>
			<form
				noValidate
				onSubmit={onSubmit}
				className="relative overflow-hidden rounded-panel border border-border bg-card"
				aria-busy={sending}
			>
				<div className="grid md:grid-cols-2">
					<div className={`${cell} md:border-r`}>
						<Label htmlFor={`${formId}-name`} className="text-base">
							{labels.name}
						</Label>
						<Input
							ref={refs.name}
							id={`${formId}-name`}
							name="name"
							autoComplete="name"
							placeholder={labels.placeholder}
							className={flat}
							value={values.name}
							onChange={update('name')}
							aria-invalid={errors.name ? true : undefined}
							aria-describedby={describe('name')}
						/>
						{errors.name && <FieldError id={describe('name')}>{errors.name}</FieldError>}
					</div>
					<div className={cell}>
						<Label htmlFor={`${formId}-email`} className="text-base">
							{labels.email}
						</Label>
						<Input
							ref={refs.email}
							id={`${formId}-email`}
							name="email"
							type="email"
							autoComplete="email"
							placeholder={labels.placeholder}
							className={flat}
							value={values.email}
							onChange={update('email')}
							aria-invalid={errors.email ? true : undefined}
							aria-describedby={describe('email')}
						/>
						{errors.email && <FieldError id={describe('email')}>{errors.email}</FieldError>}
					</div>
				</div>

				<div className={cell}>
					<Label htmlFor={`${formId}-message`} className="text-base">
						{labels.message}
					</Label>
					<Textarea
						ref={refs.message}
						id={`${formId}-message`}
						name="message"
						rows={6}
						placeholder={labels.placeholder}
						className={`${flat} min-h-52`}
						value={values.message}
						onChange={update('message')}
						aria-invalid={errors.message ? true : undefined}
						aria-describedby={describe('message')}
					/>
					{errors.message && <FieldError id={describe('message')}>{errors.message}</FieldError>}
				</div>

				<div className="flex flex-col gap-4 p-6 md:p-8">
					<div className="flex flex-col gap-2">
						<div
							ref={widgetRef}
							tabIndex={-1}
							aria-describedby={describe('turnstileToken')}
							aria-invalid={errors.turnstileToken ? true : undefined}
							className="min-h-[65px] outline-none"
						/>
						{errors.turnstileToken && (
							<FieldError id={describe('turnstileToken')}>{errors.turnstileToken}</FieldError>
						)}
					</div>

					<div className="flex flex-wrap items-center gap-4">
						<Button type="submit" size="lg" disabled={sending}>
							{sending ? labels.sending : labels.submit}
							{sending ? <Spinner /> : <SendIcon />}
						</Button>
						<div aria-live="polite" className="min-h-6 text-sm">
							{status === 'sent' && (
								<p role="status" className="text-foreground">
									{labels.success}
								</p>
							)}
						</div>
					</div>
				</div>

				{/* Honeypot: hidden from people and from password managers. Bots tend to fill it in. */}
				<div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
					<label>
						Website
						<input
							type="text"
							name="website"
							tabIndex={-1}
							autoComplete="off"
							value={values.website}
							onChange={update('website')}
						/>
					</label>
				</div>
			</form>
			{/* Send failures. Field errors stay under their fields. Outside the form: the toast's close
		    button has no type, so inside it would submit the form again. */}
			<Toaster
				position="bottom-center"
				style={TOASTER_STYLE}
				containerAriaLabel={labels.notifications}
				// Long enough to read; the close button and hover let the visitor control it.
				toastOptions={{ duration: 10_000, closeButtonAriaLabel: labels.dismiss }}
				closeButton
			/>
		</>
	);
}

function FieldError({ id, children }: { id?: string; children: React.ReactNode }) {
	return (
		<p id={id} className="text-sm text-destructive">
			{children}
		</p>
	);
}
