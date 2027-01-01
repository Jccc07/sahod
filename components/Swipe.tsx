export function Swipe({ label, remove, children }: { label: string; remove: () => void; children: React.ReactNode }) {
  return (
    <div className="swipe">
      <div>{children}</div>
      <button aria-label={`Delete ${label}`} onClick={remove}>Delete</button>
    </div>
  );
}