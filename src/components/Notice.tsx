import React from 'react';

interface NoticeProps {
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export const Notice: React.FC<NoticeProps> = ({ title, children, className = '' }) => {
  return (
    <aside
      className={`rounded-[8px] border border-[var(--line)] bg-[var(--cream)] px-3.5 py-3 text-[13px] leading-relaxed text-[var(--charcoal)] no-copy ${className}`.trim()}
    >
      {title && <p className="mb-1 text-[13px] font-bold text-[var(--charcoal)]">{title}</p>}
      <div>{children}</div>
    </aside>
  );
};
