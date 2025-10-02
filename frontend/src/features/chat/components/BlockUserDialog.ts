import { User } from '../types/index.js';

export interface BlockUserDialogResult {
	confirmed: boolean;
}

export class BlockUserDialog {
	private element: HTMLElement | null = null;
	private resolve: ((result: BlockUserDialogResult) => void) | null = null;

	public show(user: User): Promise<BlockUserDialogResult> {
		return new Promise((resolve) => {
			// Clean up any existing dialog
			if (this.element) {
				document.body.removeChild(this.element);
				this.element = null;
			}
			
			this.resolve = resolve;
			this.createElement(user);
			document.body.appendChild(this.element!);
		});
	}

	private createElement(user: User): void {
		// Overlay
		const overlay = document.createElement('div');
		overlay.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
		overlay.onclick = (e) => {
			if (e.target === overlay) {
				this.close(false);
			}
		};

		// Dialog
		const dialog = document.createElement('div');
		dialog.className = 'bg-white rounded-lg shadow-xl max-w-md mx-4 p-6';
		dialog.onclick = (e) => e.stopPropagation();

		// Icon
		const iconContainer = document.createElement('div');
		iconContainer.className = 'flex items-center justify-center w-12 h-12 mx-auto mb-4 bg-red-100 rounded-full';
		iconContainer.innerHTML = `
			<svg class="w-6 h-6 text-red-600" fill="currentColor" viewBox="0 0 24 24">
				<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8 0-1.85.63-3.55 1.69-4.9L16.9 18.31C15.55 19.37 13.85 20 12 20zm6.31-3.1L7.1 5.69C8.45 4.63 10.15 4 12 4c4.41 0 8 3.59 8 8 0 1.85-.63 3.55-1.69 4.9z"/>
			</svg>
		`;

		// Title
		const title = document.createElement('h3');
		title.className = 'text-lg font-semibold text-center text-secondary-900 mb-2';
		title.textContent = 'ユーザーをブロック';

		// Message
		const message = document.createElement('p');
		message.className = 'text-sm text-secondary-600 text-center mb-6';
		const userName = user.displayName || user.email;
		message.innerHTML = `
			<strong>${userName}</strong>をブロックしますか？<br>
			ブロックすると、このユーザーからのメッセージが表示されなくなります。
		`;

		// Buttons
		const buttonContainer = document.createElement('div');
		buttonContainer.className = 'flex gap-3';

		const cancelButton = document.createElement('button');
		cancelButton.className = 'flex-1 px-4 py-2 text-sm font-medium text-secondary-700 bg-secondary-100 hover:bg-secondary-200 rounded-lg transition-colors';
		cancelButton.textContent = 'キャンセル';
		cancelButton.onclick = (e) => {
			e.preventDefault();
			e.stopPropagation();
			this.close(false);
		};

		const confirmButton = document.createElement('button');
		confirmButton.className = 'flex-1 px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors';
		confirmButton.textContent = 'ブロック';
		confirmButton.onclick = (e) => {
			e.preventDefault();
			e.stopPropagation();
			this.close(true);
		};

		buttonContainer.appendChild(cancelButton);
		buttonContainer.appendChild(confirmButton);

		// Assemble dialog
		dialog.appendChild(iconContainer);
		dialog.appendChild(title);
		dialog.appendChild(message);
		dialog.appendChild(buttonContainer);

		overlay.appendChild(dialog);
		this.element = overlay;
	}

	private close(confirmed: boolean): void {
		if (this.element) {
			document.body.removeChild(this.element);
			this.element = null;
		}

		if (this.resolve) {
			this.resolve({ confirmed });
			this.resolve = null;
		}
	}
}
