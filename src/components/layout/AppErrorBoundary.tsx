import React from 'react';
import { Button } from '@/components/ui/button';

interface AppErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export default class AppErrorBoundary extends React.Component<React.PropsWithChildren, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'حدث خطأ غير معروف في الواجهة',
    };
  }

  componentDidCatch(error: unknown, info: unknown) {
    console.error('React render error:', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6" dir="rtl">
        <div className="max-w-lg w-full rounded-2xl border bg-card p-6 shadow-lg space-y-4 text-center">
          <h1 className="text-xl font-bold text-red-600">حدث خطأ في عرض الصفحة</h1>
          <p className="text-sm text-muted-foreground">
            بدل الشاشة البيضاء، هذه الرسالة تعرض سبب الخطأ حتى نعرف أين المشكلة.
          </p>
          <pre className="text-xs bg-muted rounded-lg p-3 overflow-auto text-left" dir="ltr">{this.state.message}</pre>
          <div className="flex gap-2 justify-center">
            <Button onClick={() => window.location.reload()}>إعادة تحميل الصفحة</Button>
            <Button variant="outline" onClick={() => { localStorage.removeItem('cl_auth_token'); window.location.href = '/admin/login'; }}>
              تسجيل دخول من جديد
            </Button>
          </div>
        </div>
      </div>
    );
  }
}
