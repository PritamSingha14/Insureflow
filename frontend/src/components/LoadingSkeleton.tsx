import { BrandLogo } from './BrandLogo';

export function FullPageLoader({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FFFFFF] px-6">
      <div className="w-full max-w-xs border-t-2 border-[#111827] pt-5">
        <BrandLogo minimal />
        <p className="mt-4 text-sm font-semibold text-[#111827]">{message}</p>
        <div className="mt-4 space-y-2.5">
          <div className="h-3 w-4/5 animate-pulse rounded-full bg-[#E5E7EB]" />
          <div className="h-3 w-full animate-pulse rounded-full bg-[#E5E7EB]" />
          <div className="h-3 w-1/2 animate-pulse rounded-full bg-[#E5E7EB]" />
        </div>
      </div>
    </div>
  );
}

export function StatCardsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-lg border border-[#E5E7EB] border-t-2 border-t-[#111827] bg-white p-5"
        >
          <div className="h-3 w-20 animate-pulse rounded-full bg-[#E5E7EB]" />
          <div className="mt-4 h-7 w-16 animate-pulse rounded bg-[#E5E7EB]" />
          <div className="mt-3 h-2.5 w-32 animate-pulse rounded-full bg-[#E5E7EB]" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white">
      <div className="border-b border-[#E5E7EB] bg-[#F8FAFC] px-5 py-3.5">
        <div className="h-3.5 w-44 animate-pulse rounded-full bg-[#E5E7EB]" />
      </div>
      <div className="divide-y divide-[#F1F5F9] p-5">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4 py-3.5">
            <div className="h-3.5 w-32 animate-pulse rounded-full bg-[#E5E7EB]" />
            <div className="h-3.5 w-44 animate-pulse rounded-full bg-[#E5E7EB]" />
            <div className="h-6 w-24 animate-pulse rounded-full bg-[#E5E7EB]" />
          </div>
        ))}
      </div>
    </div>
  );
}
