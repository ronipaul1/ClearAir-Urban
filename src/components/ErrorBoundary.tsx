import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, _errorInfo: ErrorInfo): void {
    console.error(`[ClearAir Urban] UI render error: ${error.name}`);
  }

  handleReset = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-screen bg-[#F6F9F8] flex items-center justify-center p-6"
        >
          <div className="max-w-lg w-full bg-white border border-[#DCE5E3] rounded-xl p-6 space-y-4">
            <h1 className="text-xl font-bold text-[#0F2426]">
              Display error encountered
            </h1>
            <p className="text-sm text-[#42585A] leading-relaxed">
              ClearAir Urban ran into an unexpected rendering issue. You can restore the
              workspace below without losing safety guidance access.
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#0D5C63] rounded-lg transition-colors whitespace-nowrap"
            >
              Restore Workspace
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
