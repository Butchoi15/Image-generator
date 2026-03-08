import { useState, useRef } from "react";

export default function App() {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [history, setHistory] = useState([]);
  const inputRef = useRef(null);

  async function handleGenerate(e) {
    e.preventDefault();
    if (!prompt.trim() || loading) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt.trim() }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Something went wrong");
      }

      setResult(data);
      setHistory((prev) => [
        { prompt: prompt.trim(), ...data, createdAt: Date.now() },
        ...prev,
      ]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleHistoryClick(item) {
    setResult({ imageUrl: item.imageUrl, revisedPrompt: item.revisedPrompt });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleDownload(imageUrl) {
    const link = document.createElement("a");
    link.href = imageUrl;
    link.download = `generated-${Date.now()}.png`;
    link.click();
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 text-white">
      {/* Header */}
      <header className="border-b border-white/10 bg-white/5 backdrop-blur-sm">
        <div className="mx-auto max-w-5xl px-4 py-6">
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">
            AI Image Generator
          </h1>
          <p className="mt-1 text-sm text-gray-400">
            Describe any image and watch it come to life with Gemini
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 space-y-8">
        {/* Prompt Form */}
        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="relative">
            <textarea
              ref={inputRef}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  handleGenerate(e);
                }
              }}
              placeholder="Describe the image you want to create..."
              rows={3}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-gray-500 outline-none focus:border-violet-500/50 focus:ring-2 focus:ring-violet-500/20 resize-none transition"
            />
          </div>

          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Press Ctrl+Enter to generate</p>

            <button
              type="submit"
              disabled={!prompt.trim() || loading}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-cyan-600 px-6 py-2.5 font-semibold text-white shadow-lg shadow-violet-500/25 transition hover:shadow-violet-500/40 hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-violet-500/25 disabled:hover:brightness-100"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <Spinner />
                  Generating...
                </span>
              ) : (
                "Generate Image"
              )}
            </button>
          </div>
        </form>

        {/* Error */}
        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-red-300">
            {error}
          </div>
        )}

        {/* Loading skeleton */}
        {loading && (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-2">
            <div className="aspect-square w-full max-w-2xl mx-auto rounded-xl bg-white/5 animate-pulse flex items-center justify-center">
              <div className="text-center space-y-3">
                <Spinner className="w-10 h-10 mx-auto text-violet-400" />
                <p className="text-gray-400 text-sm">Creating your image...</p>
              </div>
            </div>
          </div>
        )}

        {/* Result */}
        {result && !loading && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-2 overflow-hidden">
              <img
                src={result.imageUrl}
                alt={result.revisedPrompt || prompt}
                className="w-full rounded-xl"
              />
            </div>

            {result.revisedPrompt && (
              <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">
                  Gemini Response
                </p>
                <p className="text-sm text-gray-300">{result.revisedPrompt}</p>
              </div>
            )}

            <button
              onClick={() => handleDownload(result.imageUrl)}
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm text-gray-300 hover:bg-white/10 transition"
            >
              <DownloadIcon />
              Download Image
            </button>
          </div>
        )}

        {/* History */}
        {history.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-300">History</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {history.map((item, i) => (
                <button
                  key={item.createdAt + i}
                  onClick={() => handleHistoryClick(item)}
                  className="group relative rounded-xl overflow-hidden border border-white/10 hover:border-violet-500/50 transition aspect-square"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.prompt}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition flex items-end p-2">
                    <p className="text-xs text-white line-clamp-2">
                      {item.prompt}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function Spinner({ className = "w-4 h-4" }) {
  return (
    <svg
      className={`animate-spin ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
    </svg>
  );
}
