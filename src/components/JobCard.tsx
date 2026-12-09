import { ArrowRight, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatRelativeDatePt } from '../lib/formatters.ts';
import { getOpportunityTypeLabel } from '../shared/constants.ts';
import type { PublicJob } from '../types/index.ts';
import { JobImage } from './JobImage.tsx';

interface JobCardProps {
  job: PublicJob;
}

export function JobCard({ job }: JobCardProps) {
  const statusNote = job.isClosed
    ? 'Encerrada'
    : job.isExpired
      ? 'Prazo expirado'
      : null;

  return (
    <article className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white overflow-hidden transition-colors duration-150 hover:border-[#1769D2]/50">
      <div>
        <Link to={`/vagas/${job.slug}`} className="block aspect-[16/9] w-full overflow-hidden bg-[#EAF3FF]">
          <JobImage
            src={job.imageUrl}
            alt={`${job.title} — ${job.organization}`}
            organization={job.organization}
            className="h-full w-full transition-transform duration-200 group-hover:scale-[1.02]"
          />
        </Link>

        <div className="p-5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#64748B]">
            <span className="text-[#1769D2]">{job.category.name}</span>
            <span aria-hidden="true">·</span>
            <span>{getOpportunityTypeLabel(job.opportunityType)}</span>
            {job.isFeatured && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#16A36A] font-semibold">Destaque</span>
              </>
            )}
          </div>

          <h3 className="mt-2 font-display text-lg font-bold leading-snug text-[#12345A] group-hover:text-[#1769D2] transition-colors line-clamp-2">
            <Link to={`/vagas/${job.slug}`}>{job.title}</Link>
          </h3>

          <p className="mt-1.5 text-sm font-medium text-slate-700 truncate">
            {job.organization}
          </p>

          <div className="mt-3 flex items-center gap-1.5 text-xs text-[#64748B]">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#64748B]" aria-hidden="true" />
            <span className="truncate">
              {job.location}, {job.province}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5 bg-slate-50/60">
        <div className="text-xs text-[#64748B] tabular-nums">
          {statusNote ? (
            <span className="font-medium text-amber-700">{statusNote}</span>
          ) : (
            <span>{formatRelativeDatePt(job.publishedAt)}</span>
          )}
        </div>

        <Link
          to={`/vagas/${job.slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1769D2] hover:text-[#12345A] whitespace-nowrap shrink-0 transition-colors"
        >
          Ver oportunidade
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
