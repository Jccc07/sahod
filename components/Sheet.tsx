import { useEffect, useRef } from 'react';

export function Sheet({ label, close, children }: { label: string; close: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} aria-label={label} onCancel={e => { e.preventDefault(); close(); }}
      onClick={e => {
        // A tap on the dimmed backdrop reports the dialog itself, outside its box
        const box = e.currentTarget.getBoundingClientRect();
        if (e.target === e.currentTarget && (e.clientY < box.top || e.clientX < box.left || e.clientX > box.right)) close();
      }}>
      <i className="grip" /><h2>{label}</h2>{children}
    </dialog>
  );
}