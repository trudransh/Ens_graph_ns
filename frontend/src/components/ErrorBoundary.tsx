import { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 px-4">
          <div className="w-20 h-20 rounded-full bg-error/10 flex items-center justify-center text-4xl">
            !
          </div>
          <h2 className="text-2xl font-semibold text-error">
            Something went wrong
          </h2>
          <p className="text-text-secondary text-center max-w-md">
            {this.state.error?.message || "An unexpected error occurred"}
          </p>
          <button
            onClick={() => {
              this.setState({ hasError: false, error: null });
              window.location.href = "/";
            }}
            className="mt-2 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm transition-colors cursor-pointer"
          >
            Go Home
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
