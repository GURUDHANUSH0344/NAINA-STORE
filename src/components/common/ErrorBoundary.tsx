import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Something went wrong.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F1E8D5]/40 p-6">
          <div className="max-w-md w-full rounded-2xl bg-white p-6 text-center shadow-lg border border-red-100">
            <AlertCircle className="h-12 w-12 text-red-600 mx-auto mb-3" />
            <h2 className="font-display text-xl font-semibold text-[#26352B]">
              Something went wrong
            </h2>
            <p className="mt-2 text-sm text-[#26352B]/70">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#234B36] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1a3828]"
            >
              <RefreshCw className="h-4 w-4" />
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
