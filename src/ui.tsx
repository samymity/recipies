import { Minus, Plus, Soup } from 'lucide-react';
import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import { useBack } from './device';
import { usePhoto } from './store';

export const Toast = createContext<(message: string) => void>(() => {});
export const useToast = () => useContext(Toast);

/** A panel that slides up from the bottom. Tapping outside it or pressing back closes it. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useBack(onClose);
  useEffect(() => {
    ref.current?.showModal();
    // Otherwise the first field takes the focus and the keyboard covers the list.
    heading.current?.focus();
  }, []);
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="sheet-body">
        <h2 ref={heading} tabIndex={-1}>
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
}

export function Confirm({ title, text, action, onConfirm, onClose }: { title: string; text: string; action: string; onConfirm: () => void; onClose: () => void }) {
  return (
    <Sheet title={title} onClose={onClose}>
      <p>{text}</p>
      <div className="row-buttons">
        <button className="button quiet" onClick={onClose}>
          Cancel
        </button>
        <button className="button danger" onClick={onConfirm}>
          {action}
        </button>
      </div>
    </Sheet>
  );
}

export function Stepper({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button aria-label="Fewer servings" disabled={value <= 1} onClick={() => onChange(value - 1)}>
        <Minus size={18} />
      </button>
      <output>
        {value} {value === 1 ? 'serving' : 'servings'}
      </output>
      <button aria-label="More servings" disabled={value >= 50} onClick={() => onChange(value + 1)}>
        <Plus size={18} />
      </button>
    </div>
  );
}

export function Photo({ photoId, className }: { photoId: string | null; className: string }) {
  const url = usePhoto(photoId);
  return url ? (
    <img className={className} src={url} alt="" />
  ) : (
    <span className={`${className} no-photo`} aria-hidden>
      <Soup strokeWidth={1.5} />
    </span>
  );
}
