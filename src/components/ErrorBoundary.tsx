import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Something went wrong.' };
  }

  componentDidCatch(error: Error) {
    console.error('Vastra UI boundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8F4] text-[#111111] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E6E0D6] p-8 text-center">
            <h1 className="font-display text-3xl font-semibold mb-3">Unable to display this view</h1>
            <p className="text-sm text-[#5C564E] mb-6 leading-relaxed">
              We encountered an unexpected error while loading data. Please refresh the page or try again.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-[#111111] text-white text-sm font-medium hover:bg-[#C86D1F] transition-colors cursor-pointer"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
