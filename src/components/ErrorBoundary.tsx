import { Component, ErrorInfo, ReactNode } from 'react';
import { RotateCcw, ShieldAlert } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Terjadi kesalahan tidak terduga.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-screen bg-[#0F172A] text-[#F8FAFC] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#1E293B] border border-[#334155] rounded-lg p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-[#F59E0B]">
              <ShieldAlert className="w-5 h-5 shrink-0" />
              <h1 className="font-display text-base font-bold text-[#F8FAFC]">
                Terjadi kendala pada tampilan
              </h1>
            </div>
            <p className="text-xs text-[#CBD5E1] leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#38BDF8] text-[#0F172A] rounded hover:bg-[#7DD3FC] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Muat ulang MotoLens AI
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
