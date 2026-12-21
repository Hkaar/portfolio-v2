/** Ring spinner for busy buttons. Decorative; the button text carries the state. */
export function Spinner() {
	return (
		<svg
			aria-hidden="true"
			data-spinner
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			className="size-4 animate-spin"
		>
			<circle cx="12" cy="12" r="9" className="opacity-25" />
			<path d="M21 12a9 9 0 0 0-9-9" />
		</svg>
	);
}
