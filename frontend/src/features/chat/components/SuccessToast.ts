export class SuccessToast {
	public static show(message: string, duration: number = 3000): void {
		const toast = document.createElement('div');
		toast.className = 'fixed top-4 right-4 bg-green-600 text-white px-6 py-3 rounded-lg shadow-lg z-50 transform translate-x-full transition-transform duration-300';

		toast.innerHTML = `
			<div class="flex items-center gap-3">
				<svg class="w-5 h-5 text-green-100" fill="none" viewBox="0 0 24 24" stroke="currentColor">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
				</svg>
				<span class="font-medium">${message}</span>
			</div>
		`;

		document.body.appendChild(toast);

		// Show animation
		setTimeout(() => {
			toast.classList.remove('translate-x-full');
		}, 100);

		// Hide animation
		setTimeout(() => {
			toast.classList.add('translate-x-full');
			setTimeout(() => {
				if (document.body.contains(toast)) {
					document.body.removeChild(toast);
				}
			}, 300);
		}, duration);
	}
}