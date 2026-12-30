import React from "react";
import "./status.scss";

/**
 * Global React Error Boundary.
 * Catches unexpected JavaScript render errors anywhere in the component tree
 * so users see a friendly fallback screen instead of a blank page.
 *
 * - Development: Displays error message details to aid debugging.
 * - Production: Hides internal details and offers safe recovery actions.
 */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    if (import.meta.env.DEV) {
      console.error("[ErrorBoundary][DEV]", error, errorInfo);
    }
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = "/";
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary">
          <div className="error-boundary__card">
            <h1 className="error-boundary__title">Something went wrong</h1>
            <p className="error-boundary__message">
              An unexpected error occurred while rendering this page. You can reload the page or return to the home screen.
            </p>

            {import.meta.env.DEV && this.state.error && (
              <pre className="error-boundary__details">
                {this.state.error.toString()}
              </pre>
            )}

            <div className="error-boundary__actions">
              <button
                type="button"
                className="button primary-button"
                onClick={this.handleReload}
              >
                Reload Page
              </button>
              <button
                type="button"
                className="button error-boundary__btn-secondary"
                onClick={this.handleGoHome}
              >
                Go Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
