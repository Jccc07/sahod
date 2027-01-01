import { useEffect, useRef } from 'react';

export function Sheet({ label, close, children }: { label: string; close: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} aria-label={label} onCancel={e => { e.preventDefault(); close(); }}>
      <i className="grip" /><h2>{label}</h2>{children}
    </dialog>
  );
}