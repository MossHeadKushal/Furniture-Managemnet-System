import { Component } from 'react';
import { Link } from 'react-router-dom';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    if (import.meta.env.DEV) {
      console.error('Admin ErrorBoundary caught:', error);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-pure-white flex items-center justify-center px-4">
          <div className="max-w-md w-full p-8 rounded-2xl bg-[#FAFAFA] text-center flex flex-col items-center gap-4 shadow-sm">
            <h1 className="font-headline text-headline-md text-charcoal-black">
              Something went wrong
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              An unexpected error occurred in the admin portal. Please reload or return to the
              dashboard.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 bg-primary text-pure-white rounded-full font-label text-label-md"
              >
                Reload Page
              </button>
              <Link
                to="/"
                onClick={() => this.setState({ hasError: false })}
                className="px-5 py-2.5 bg-pure-white text-primary rounded-full font-label text-label-md"
              >
                Dashboard
              </Link>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
