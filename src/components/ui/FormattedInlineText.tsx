import React from 'react';

interface FormattedInlineTextProps {
  text: string;
  className?: string;
}

/**
 * Safely renders inline `code` and **bold** spans without raw markdown characters.
 */
export function FormattedInlineText({
  text,
  className,
}: FormattedInlineTextProps) {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);

  return (
    <span className={className}>
      {tokens.map((part, idx) => {
        if (!part) return null;
        if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
          return (
            <code
              key={idx}
              className="mx-0.5 inline rounded border border-neutral-800 bg-neutral-950 px-1.5 py-0.5 font-mono text-[0.88em] text-neutral-100"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
          return (
            <strong key={idx} className="font-medium text-neutral-50">
              {part.slice(2, -2)}
            </strong>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </span>
  );
}
