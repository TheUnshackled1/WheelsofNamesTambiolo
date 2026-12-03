export interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel: string;
  resolve: (value: boolean) => void;
}

type Handler = (req: ConfirmRequest) => void;

let handler: Handler | null = null;

export function registerConfirmHandler(fn: Handler): () => void {
  handler = fn;
  return () => {
    if (handler === fn) handler = null;
  };
}

/** Cross-platform themed confirmation modal. */
export function confirmAction(title: string, message: string, confirmLabel = 'Yes'): Promise<boolean> {
  return new Promise((resolve) => {
    if (handler) {
      handler({ title, message, confirmLabel, resolve });
    } else {
      resolve(false);
    }
  });
}
