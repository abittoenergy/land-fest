import type { CSSProperties, ElementType, ReactNode } from "react";

type Props = {
  children: ReactNode;
  as?: ElementType;
  /** Kept for API compatibility; stagger timing is handled by GSAP's batch. */
  delay?: number;
  className?: string;
};

/**
 * Marks content to fade + lift in when scrolled into view.
 * The motion itself is driven by `useFestAnimations` (ScrollTrigger.batch);
 * the `.reveal` class only sets the pre-animation state in CSS.
 */
export function Reveal({ children, as: Tag = "div", delay = 0, className = "" }: Props) {
  return (
    <Tag className={`reveal ${className}`.trim()} style={{ "--d": `${delay}ms` } as CSSProperties}>
      {children}
    </Tag>
  );
}
