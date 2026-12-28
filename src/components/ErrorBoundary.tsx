import { Component, type ErrorInfo, type ReactNode } from 'react';
import { extractErrorMessage } from '../lib/format';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: extractErrorMessage(error),
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught application error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#080B12] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#0F1623] border border-slate-800 rounded-xl p-8 text-center">
            <h1 className="font-display text-3xl font-bold tracking-tight text-white mb-3">
              Something went wrong
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed mb-6">
              {this.state.message || 'An unexpected error occurred while loading Vinu Store.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
