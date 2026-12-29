import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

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
    return {
      hasError: true,
      message: error?.message || 'অপ্রত্যাশিত ত্রুটি ঘটেছে।',
    };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'ডাটা লোড করতে সমস্যা হয়েছে। অনুগ্রহ করে পুনরায় চেষ্টা করুন।';
      if (this.state.message.includes('permission') || this.state.message.includes('Missing or insufficient')) {
        friendly = 'এই তথ্য দেখার বা পরিবর্তনের অনুমতি আপনার নেই। সঠিক অ্যাকাউন্ট দিয়ে লগইন করুন।';
      }
      return (
        <div className="min-h-screen bg-canvas flex items-center justify-center p-5">
          <div className="w-full max-w-md bg-white rounded-3xl border border-border-hair soft-card p-6 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-due-soft text-due flex items-center justify-center">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold text-ink">একটি সমস্যা হয়েছে</h2>
            <p className="text-sm text-ink-muted leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[46px] rounded-xl bg-forest text-white font-semibold inline-flex items-center justify-center gap-2 hover:bg-forest-mid transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              পুনরায় চালু করুন
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
