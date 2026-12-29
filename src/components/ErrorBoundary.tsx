import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = 'Something went wrong while loading your care data.';
    if (error.message.includes('permission-denied') || error.message.includes('Missing or insufficient permissions')) {
      message = 'You do not have permission to view or change this record. Please check that you are signed in with the right account.';
    } else if (error.message.includes('Quota exceeded')) {
      message = 'Daily database usage limit was reached. Please try again tomorrow after midnight Pacific time.';
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F5F7FB] p-6">
          <div className="max-w-lg rounded-xl border border-[#FECACA] bg-[#FFFFFF] p-7 text-center">
            <AlertTriangle className="mx-auto h-10 w-10 text-[#DC2626]" aria-hidden="true" />
            <h1 className="mt-4 font-display text-2xl font-bold text-[#0F172A]">
              Unable to load this view
            </h1>
            <p className="mt-2.5 text-base leading-relaxed text-[#334155]">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-6 text-sm font-semibold text-white hover:bg-[#1652A8] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reload GharCare
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
