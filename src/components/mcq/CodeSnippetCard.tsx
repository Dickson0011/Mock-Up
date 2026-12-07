import { Highlight, themes } from 'prism-react-renderer';
import { cn } from '@/lib/utils';

interface CodeSnippetCardProps {
  code: string;
  language?: string;
  label?: string;
  className?: string;
}

export function CodeSnippetCard({
  code,
  language = 'javascript',
  label,
  className,
}: CodeSnippetCardProps) {
  const normalizedLang = language === 'js' ? 'javascript' : language;

  return (
    <div
      className={cn(
        'overflow-hidden rounded-lg border border-neutral-800 bg-neutral-950',
        className
      )}
    >
      <div className="flex items-center justify-between border-b border-neutral-800 bg-neutral-900 px-3 py-2">
        <span className="font-mono text-xs text-neutral-500">
          {label ?? normalizedLang}
        </span>
      </div>

      <Highlight theme={themes.vsDark} code={code.trimEnd()} language={normalizedLang}>
        {({ className: hlClass, style, tokens, getLineProps, getTokenProps }) => (
          <pre
            className={cn(
              hlClass,
              'overflow-x-auto p-3 sm:p-4 font-mono text-xs sm:text-[13px] leading-relaxed'
            )}
            style={{ ...style, backgroundColor: 'transparent', margin: 0 }}
          >
            {tokens.map((line, i) => (
              <div key={i} {...getLineProps({ line })} className="table-row">
                <span className="table-cell select-none pr-4 text-right text-xs text-neutral-600 tabular-nums">
                  {i + 1}
                </span>
                <span className="table-cell">
                  {line.map((token, key) => (
                    <span key={key} {...getTokenProps({ token })} />
                  ))}
                </span>
              </div>
            ))}
          </pre>
        )}
      </Highlight>
    </div>
  );
}
