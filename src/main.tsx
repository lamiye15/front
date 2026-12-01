import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error?.message || 'Gözlənilməz xəta baş verdi.' };
  }

  componentDidCatch(error: Error) {
    console.error('[bagevim.az UI ErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-neutral-950 text-neutral-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-3xl border border-amber-400/30 bg-neutral-900 p-6 text-center space-y-4">
            <h1 className="text-xl font-extrabold text-amber-400">bagevim.az</h1>
            <p className="text-sm text-neutral-300">
              Səhifənin göstərilməsi zamanı müvəqqəti xəta yarandı.
            </p>
            {this.state.errorMessage && (
              <p className="text-xs font-mono text-neutral-400 bg-neutral-950 rounded-xl p-3 break-words">
                {this.state.errorMessage}
              </p>
            )}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-full bg-amber-400 px-6 py-2.5 text-xs font-extrabold text-neutral-950 cursor-pointer"
            >
              Səhifəni Yenilə
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
