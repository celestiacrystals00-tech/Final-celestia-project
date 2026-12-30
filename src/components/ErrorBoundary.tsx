import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const raw = error instanceof Error ? error.message : String(error ?? '');
    let friendly = 'An unexpected error occurred while loading this page.';
    if (raw.includes('Missing or insufficient permissions') || raw.includes('PERMISSION_DENIED')) {
      friendly = 'You do not have permission to perform this action.';
    } else if (raw.includes('unavailable') || raw.includes('offline')) {
      friendly = 'Unable to reach the server right now. Please check your connection and try again.';
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: unknown) {
    console.error('Application error boundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#fbf3ee] px-5 py-12 text-center text-[#5c2334]">
          <div className="max-w-md rounded-3xl border border-[#e8d5cd] bg-white/90 p-8 shadow-sm">
            <h1 className="font-serif text-2xl font-medium">Celestia Store</h1>
            <p className="mt-3 text-sm text-[#7a4b58]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 rounded-full bg-[#b84c6f] px-6 py-2.5 text-sm font-bold text-white transition hover:opacity-90"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
