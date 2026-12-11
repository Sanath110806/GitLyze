import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { analysisApi } from '../api/client';
import { ChatPanel } from '../components/ChatPanel';
import { Navbar } from '../components/Navbar';

export function ChatPage() {
  const { id } = useParams();
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    analysisApi
      .getById(id)
      .then((res) => {
        if (active) setAnalysis(res.analysis);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load repository context.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <div className="min-h-screen bg-black text-neutral-100">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 sm:px-6 py-6 space-y-4">
        <div className="flex items-center justify-between">
          <Link
            to={`/analysis/${id}`}
            className="inline-flex items-center gap-1.5 text-xs text-neutral-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Analysis</span>
          </Link>

          {analysis && (
            <span className="text-xs font-mono text-neutral-400">
              {analysis.owner}/{analysis.repositoryName}
            </span>
          )}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20 gap-2 text-xs font-mono text-neutral-400">
            <Loader2 className="h-4 w-4 animate-spin text-white" />
            Loading workspace...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-500/20 bg-red-950/20 p-5 text-xs text-red-300">{error}</div>
        ) : (
          <ChatPanel
            analysisId={analysis._id}
            repoLabel={`${analysis.owner}/${analysis.repositoryName}`}
            fullHeight
          />
        )}
      </main>
    </div>
  );
}
