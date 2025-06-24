export abstract class BasePage {
  protected element: HTMLElement | null = null;

  /**
   * Renders the component and attaches it to the target element.
   * This is where you should create the DOM structure and perform initial setup.
   * @param target The parent element to mount the component into.
   */
  abstract mount(target: HTMLElement): void;

  /**
   * Updates the component's state or appearance based on new data.
   * This can be called to refresh the component without a full remount.
   * @param data Optional data to update the component with.
   */
  abstract update(data?: unknown): void;

  /**
   * Cleans up the component before it's removed from the DOM.
   * This is where you should remove event listeners, unsubscribe from stores,
   * and release any other resources to prevent memory leaks.
   */
  abstract unmount(): void;
}
