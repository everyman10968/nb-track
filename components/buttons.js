'use client';

import { useFormStatus } from 'react-dom';

export function SubmitButton({ children, pendingText = 'กำลังบันทึก...', className = 'btn btn-primary', confirmText }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={className}
      onClick={(e) => {
        if (confirmText && !window.confirm(confirmText)) e.preventDefault();
      }}
    >
      {pending ? pendingText : children}
    </button>
  );
}

export function PrintButton({ children = 'พิมพ์', className = 'btn btn-light' }) {
  return (
    <button type="button" className={className} onClick={() => window.print()}>
      {children}
    </button>
  );
}
