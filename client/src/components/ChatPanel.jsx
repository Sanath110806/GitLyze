import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Bot, FileCode2, Loader2, Send, Trash2, User } from 'lucide-react';
import { chatApi } from '../api/client';

const SUGGESTED_QUESTIONS = [
  'Explain how this project works at a high level.',
  'Where are the main entry points and how does data flow?',
  'Which files handle configuration, routing, or database connections?',
  'Identify potential security risks or code-quality improvements.',
];

export function ChatPanel({ analysisId, repoLabel, fullHeight = false }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    let active = true;
    setLoadingHistory(true);
    setError('');
    chatApi
      .history(analysisId)
      .then((data) => {
        if (active) setMessages(data.messages || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load chat history.');
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, [analysisId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (textToSend) => {
    const clean = (textToSend ?? input).trim();
    if (!clean || sending) return;

    setError('');
    setSending(true);
    if (!textToSend) setInput('');

    const optimisticUser = {
      _id: `temp-${Date.now()}`,
      role: 'user',
      message: clean,
      referencedFiles: [],
    };
    setMessages((prev) => [...prev, optimisticUser]);

    try {
      const res = await chatApi.send(analysisId, clean);
      setMessages((prev) => [
        ...prev.filter((m) => m._id !== optimisticUser._id),
        res.userMessage,
        res.assistantMessage,
      ]);
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m._id !== optimisticUser._id));
      setError(err.message || 'Failed to get AI response.');
      if (!textToSend) setInput(clean);
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    if (sending || messages.length === 0) return;
    try {
      await chatApi.clear(analysisId);
      setMessages([]);
    } catch (err) {
      setError(err.message || 'Could not clear chat history.');
    }
  };

  return (
    <div
      className={`flex flex-col rounded-lg border border-zinc-800 bg-[#111114] overflow-hidden ${
        fullHeight ? 'h-[calc(100vh-11rem)] min-h-[520px]' : 'h-[580px]'
      }`}
    >
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-emerald-400" />
          <div>
            <h3 className="text-sm font-medium text-zinc-100">AI Codebase Assistant</h3>
            <p className="text-[11px] text-zinc-500 font-mono">Grounded in {repoLabel}</p>
          </div>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            className="flex items-center gap-1 rounded px-2 py-1 text-xs text-zinc-400 hover:bg-zinc-900 hover:text-red-400 transition-colors cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {loadingHistory ? (
          <div className="flex items-center justify-center h-full text-xs text-zinc-500 font-mono gap-2">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Loading conversation...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center max-w-lg mx-auto space-y-4">
            <div className="rounded-full border border-zinc-800 bg-zinc-900 p-3 text-emerald-400">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-medium text-zinc-200">Ask anything about {repoLabel}</h4>
              <p className="mt-1 text-xs text-zinc-500">
                Answers are grounded in the repository&apos;s indexed tree, dependencies, and retrieved file excerpts.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="rounded-md border border-zinc-800 bg-[#09090b] p-2.5 text-left text-xs text-zinc-300 hover:border-emerald-500/40 hover:text-zinc-100 transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg._id}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-zinc-800 bg-zinc-900 text-emerald-400">
                  <Bot className="h-3.5 w-3.5" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-emerald-500/15 border border-emerald-500/30 text-zinc-100'
                    : 'bg-[#09090b] border border-zinc-800 text-zinc-200'
                }`}
              >
                {msg.role === 'assistant' ? (
                  <div className="prose prose-invert prose-sm max-w-none prose-p:my-1.5 prose-pre:bg-zinc-900 prose-pre:border prose-pre:border-zinc-800 prose-code:text-emerald-300 prose-code:font-mono prose-code:text-xs">
                    <ReactMarkdown>{msg.message}</ReactMarkdown>
                  </div>
                ) : (
                  <p className="whitespace-pre-wrap">{msg.message}</p>
                )}

                {Array.isArray(msg.referencedFiles) && msg.referencedFiles.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-zinc-800/80 pt-2">
                    {msg.referencedFiles.map((file) => (
                      <span
                        key={file}
                        className="inline-flex items-center gap-1 rounded bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 text-[11px] font-mono text-zinc-400"
                      >
                        <FileCode2 className="h-3 w-3 text-blue-400" />
                        {file}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {msg.role === 'user' && (
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-zinc-800 bg-zinc-900 text-zinc-400">
                  <User className="h-3.5 w-3.5" />
                </div>
              )}
            </div>
          ))
        )}

        {sending && (
          <div className="flex items-center gap-3">
            <div className="flex h-7 w-7 items-center justify-center rounded-md border border-zinc-800 bg-zinc-900 text-emerald-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            </div>
            <div className="rounded-lg border border-zinc-800 bg-[#09090b] px-3.5 py-2 text-xs text-zinc-400 font-mono">
              Inspecting codebase context...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {error && (
        <div className="border-t border-red-900/50 bg-red-950/30 px-4 py-2 text-xs text-red-300">
          {error}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="border-t border-zinc-800 bg-[#09090b] p-3 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about entry points, auth, dependencies, or files..."
          disabled={sending}
          className="flex-1 rounded-md border border-zinc-800 bg-[#111114] px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:border-emerald-500/60 focus:outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-3.5 py-2 text-sm font-medium text-zinc-950 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <Send className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}
