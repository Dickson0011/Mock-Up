import { BookOpen, ExternalLink } from 'lucide-react';
import { Badge } from '@/components/ui/primitives';
import type { StudyResource } from '@/types/schema';

export function StudyResourceCard({ resource }: { resource: StudyResource }) {
  return (
    <a
      href={resource.url}
      target="_blank"
      rel="noreferrer"
      className="group flex items-center justify-between gap-3 rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2.5 transition-colors duration-150 hover:border-neutral-700 hover:bg-neutral-800/40"
    >
      <div className="flex min-w-0 items-center gap-3">
        <BookOpen className="h-4 w-4 shrink-0 text-neutral-500" strokeWidth={1.5} />
        <div className="min-w-0">
          <div className="truncate text-xs font-medium text-neutral-100 transition-colors duration-150 group-hover:text-red-400">
            {resource.title}
          </div>
          <div className="mt-1 flex items-center gap-2">
            <Badge tone="neutral">{resource.source}</Badge>
          </div>
        </div>
      </div>
      <ExternalLink
        className="h-4 w-4 shrink-0 text-neutral-500 transition-colors duration-150 group-hover:text-neutral-100"
        strokeWidth={1.5}
      />
    </a>
  );
}
