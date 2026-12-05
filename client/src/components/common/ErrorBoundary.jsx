import { Component } from 'react';
import ErrorFallback from './ErrorFallback.jsx';

/**
 * Catches rendering errors anywhere below it and shows ErrorFallback instead
 * of a blank white page. (Error boundaries must be class components.)
 */
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    if (import.meta.env.DEV) {
      console.error('Uncaught UI error:', error, info.componentStack);
    }
  }

  handleRetry = () => {
    this.setState({ error: null });
  };

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-ivory">
          <ErrorFallback
            title="This page could not be displayed"
            message="Please try again. If the problem continues, refresh the page."
            onRetry={this.handleRetry}
          />
        </div>
      );
    }
    return this.props.children;
  }
}
