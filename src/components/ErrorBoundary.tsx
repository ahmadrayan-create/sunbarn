import { Component, type ErrorInfo, type ReactNode } from 'react';
import { TRANSLATIONS } from '../i18n/translations';
import { setDataMode, setDemoSession } from '../services/dataSource';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

function getSavedLang(): 'en' | 'ur' {
  try {
    return window.localStorage.getItem('sunbarn_language') === 'ur' ? 'ur' : 'en';
  } catch {
    return 'en';
  }
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || null,
    };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error captured cleanly by register-styled boundary
  }

  private handleTryAgain = () => {
    this.setState({ hasError: false, errorMessage: null });
  };

  private handleOpenDemo = () => {
    setDataMode('demo', false);
    setDemoSession('demo-farm-okara1', 'demo@sunbarn.pk');
    this.setState({ hasError: false, errorMessage: null });
    window.location.assign('/app?demo=1');
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const lang = getSavedLang();
    const copy = TRANSLATIONS[lang].errorBoundary;

    return (
      <div
        dir={lang === 'ur' ? 'rtl' : 'ltr'}
        className="min-h-screen bg-milk text-ink flex items-center justify-center px-4 py-10"
      >
        <div className="max-w-lg w-full border border-hairline bg-milk-2 rounded-[2px] p-6 sm:p-8 space-y-5">
          <div className="pb-3 border-b border-hairline flex items-center justify-between gap-3">
            <span className="font-mono-tabular text-xs text-muted">
              {TRANSLATIONS[lang].brand}
            </span>
            <span className="font-mono-tabular text-xs text-alert-red">
              {copy.tag}
            </span>
          </div>

          <h1 className="font-display text-2xl font-medium text-ink">
            {copy.title}
          </h1>
          <p className="text-sm text-muted leading-relaxed">{copy.body}</p>

          {this.state.errorMessage && (
            <p className="font-mono-tabular text-xs text-muted border-s-2 border-hairline ps-3 break-words">
              {this.state.errorMessage}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={this.handleTryAgain}
              className="min-h-[44px] px-5 py-2.5 bg-ink text-milk rounded-[2px] text-sm font-medium hover:bg-barn-blue transition-colors cursor-pointer"
            >
              {copy.tryAgain}
            </button>
            <button
              type="button"
              onClick={this.handleOpenDemo}
              className="min-h-[44px] px-5 py-2.5 border border-ink bg-milk text-ink rounded-[2px] text-sm font-medium hover:bg-butter-sun transition-colors cursor-pointer"
            >
              {copy.openDemo}
            </button>
          </div>
        </div>
      </div>
    );
  }
}
