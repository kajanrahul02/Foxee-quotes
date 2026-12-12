import { AlertTriangle, BookOpen } from 'lucide-react';
import { useState } from 'react';

interface ReliabilitySectionProps {
  totalCount: number;
  isSimulatingFailure: boolean;
  onSimulateFailure: () => void;
}

const ARCHIVAL_PLATE_PATH = '/src/assets/images/archival_folio_plate_1797045735027.jpg';

export function ReliabilitySection({
  totalCount,
  isSimulatingFailure,
  onSimulateFailure,
}: ReliabilitySectionProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <section
      id="resilience"
      aria-labelledby="resilience-heading"
      className="py-12 border-t border-neutral-200"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-5 flex flex-col">
          <div className="relative flex-1 min-h-[260px] rounded-lg overflow-hidden border border-neutral-200 bg-[#F7F7F6]">
            {!imageFailed ? (
              <img
                src={ARCHIVAL_PLATE_PATH}
                alt="An open linen-bound commonplace notebook and black fountain pen on a pale limestone table"
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-neutral-100 to-neutral-200">
                <BookOpen className="w-10 h-10 text-neutral-500 mb-3" aria-hidden="true" />
                <p className="font-serif text-xl text-neutral-800">Commonplace Archive</p>
                <p className="mt-1 text-xs text-neutral-600">
                  Persistent SQLite Literary Ledger
                </p>
              </div>
            )}
          </div>
          <p className="mt-2.5 text-xs font-serif italic text-neutral-500">
            Fig. 1 — Archival commonplace ledger where distinct entries persist across server
            restarts.
          </p>
        </div>

        <div className="lg:col-span-7 flex flex-col justify-between bg-[#F7F7F6] border border-neutral-200 rounded-lg p-6 sm:p-8">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-neutral-500">
              Architecture &amp; Resilience
            </p>
            <h2
              id="resilience-heading"
              className="mt-2 font-serif text-3xl font-medium text-neutral-950 text-balance"
            >
              Built to Preserve History Through Outages
            </h2>
            <p className="mt-4 text-sm sm:text-base text-neutral-700 leading-relaxed max-w-2xl">
              Every quote request runs server-side with a 5-second timeout against the external quote
              provider. Before saving, the backend enforces a unique constraint on quote text and
              author so duplicates never clutter your archive.
            </p>

            <dl className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-neutral-200">
              <div>
                <dt className="text-xs uppercase tracking-wider text-neutral-500">
                  Saved Quotes
                </dt>
                <dd className="mt-1 font-mono tabular-nums text-2xl font-medium text-neutral-950">
                  {totalCount}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-neutral-500">
                  Upstream Timeout
                </dt>
                <dd className="mt-1 font-mono tabular-nums text-2xl font-medium text-neutral-950">
                  5,000 ms
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-neutral-500">
                  Storage Engine
                </dt>
                <dd className="mt-1 font-mono text-2xl font-medium text-neutral-950">
                  SQLite
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-8 pt-6 border-t border-neutral-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <p className="text-xs text-neutral-600 max-w-md leading-relaxed">
              Verify graceful outage handling: trigger a simulated backend timeout and confirm the
              saved archive remains interactive.
            </p>
            <button
              type="button"
              onClick={onSimulateFailure}
              disabled={isSimulatingFailure}
              className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 text-xs font-medium text-neutral-800 bg-white border border-neutral-300 rounded-md hover:border-neutral-500 hover:text-neutral-950 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
              <span>{isSimulatingFailure ? 'Testing…' : 'Simulate API Failure'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
