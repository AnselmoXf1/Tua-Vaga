import { useState } from 'react';
import { Building2 } from 'lucide-react';
import { resolveApiUrl } from '../lib/api.ts';

interface JobImageProps {
  src: string | null | undefined;
  alt: string;
  organization: string;
  className?: string;
}

export function JobImage({ src, alt, organization, className = '' }: JobImageProps) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = resolveApiUrl(src);

  const initials = organization
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  if (!resolvedSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#12345A] to-[#1769D2] text-white select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="flex items-center gap-2 opacity-90">
          <Building2 className="h-5 w-5" aria-hidden="true" />
          <span className="font-display text-lg font-bold tracking-tight">
            {initials || 'TV'}
          </span>
        </div>
        <span className="mt-1 px-4 text-center text-xs text-[#EAF3FF]/90 truncate max-w-full">
          {organization}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
