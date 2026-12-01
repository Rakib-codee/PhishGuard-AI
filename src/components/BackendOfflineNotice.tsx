import { AlertTriangle, Terminal } from 'lucide-react';

interface BackendOfflineNoticeProps {
  message?: string;
}

export function BackendOfflineNotice({ message }: BackendOfflineNoticeProps) {
  return (
    <div className="rounded-xl border border-slate-800 bg-[#111827] p-6">
      <div className="flex items-start gap-3">
        <AlertTriangle
          className="mt-0.5 h-5 w-5 shrink-0 text-amber-400"
          aria-hidden="true"
        />
        <div>
          <p className="text-sm font-semibold text-amber-400">
            FastAPI Backend Offline
          </p>
          <p className="mt-1 text-sm leading-relaxed text-slate-300">
            {message ??
              'This view requires live responses from the Python FastAPI backend on port 8001.'}
          </p>
        </div>
      </div>
      <div className="mt-4 rounded-lg bg-[#0B1120] p-4">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
          <Terminal className="h-4 w-4 text-teal-400" aria-hidden="true" />
          <span>Run Python FastAPI Backend Locally</span>
        </div>
        <pre className="mt-2.5 overflow-x-auto font-mono text-xs leading-relaxed text-slate-300">
          <code>
            cd backend && python -m venv .venv && source .venv/bin/activate
            {'\n'}pip install -r requirements.txt && uvicorn app.main:app --reload --port 8001
          </code>
        </pre>
      </div>
    </div>
  );
}
