import { Component } from 'react';
import { Button } from '../ui/Button.jsx';

export class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error('UI error', error, info.componentStack); }
  componentDidUpdate(prev) { if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null }); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="mx-auto grid min-h-[50vh] max-w-md place-items-center px-4 text-center">
        <div className="space-y-4">
          <h1 className="text-2xl font-bold">Something broke on this page</h1>
          <p className="text-sm text-muted">The rest of the site is fine. Reload to try again.</p>
          <Button onClick={() => window.location.reload()}>Reload page</Button>
        </div>
      </div>
    );
  }
}
