function isSafeAttribute(name: string): boolean {
  const normalized = name.toLowerCase();
  if (normalized.startsWith('on') || normalized === 'srcdoc' || normalized === 'href') {
    return false;
  }
  return (
    normalized === 'id' ||
    normalized === 'type' ||
    normalized === 'role' ||
    normalized === 'for' ||
    normalized.startsWith('aria-') ||
    normalized.startsWith('data-')
  );
}

export function clearElement(element: Element): void {
  while (element.firstChild) {
    element.removeChild(element.firstChild);
  }
}

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  options: {
    text?: string;
    className?: string;
    attrs?: Record<string, string>;
  } = {},
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (options.text !== undefined) {
    node.textContent = options.text;
  }
  if (options.className) {
    node.className = options.className;
  }
  if (options.attrs) {
    for (const [name, value] of Object.entries(options.attrs)) {
      if (!isSafeAttribute(name)) {
        throw new Error(`Refusing to set unsafe attribute: ${name}`);
      }
      node.setAttribute(name, value);
    }
  }
  return node;
}

export async function sendMessage<T>(message: unknown): Promise<T> {
  return (await chrome.runtime.sendMessage(message)) as T;
}
