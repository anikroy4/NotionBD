import { Check } from 'lucide-react';

export default function NotionCheckbox({ checked, onChange, label, size = 'md' }) {
  const boxSize = size === 'sm' ? 'h-4 w-4' : 'h-[18px] w-[18px]';
  const iconSize = size === 'sm' ? 'h-2.5 w-2.5' : 'h-3 w-3';

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onChange?.(!checked);
      }}
      className="group inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-hover"
    >
      <span
        className={`flex ${boxSize} items-center justify-center rounded-[5px] border-[1.5px] transition-all duration-150 ${
          checked
            ? 'border-[var(--status-done-dot)] bg-[var(--status-done-dot)] text-white scale-100'
            : 'border-strong bg-transparent group-hover:border-accent'
        }`}
      >
        {checked && <Check aria-hidden="true" strokeWidth={3} className={iconSize} />}
      </span>
    </button>
  );
}
