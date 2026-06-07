import { Navigate } from 'react-router-dom';
import { ReactNode, useEffect, useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { adminService } from '@/lib/adminService';
import LoadingSpinner from '@/components/layout/LoadingSpinner';

interface AdminGuardProps {
  children: ReactNode;
}

export default function AdminGuard({ children }: AdminGuardProps) {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [error, setError] = useState('');

  const checkSession = () => {
    setAllowed(null);
    setError('');
    let mounted = true;
    adminService.session()
      .then(() => { if (mounted) setAllowed(true); })
      .catch((err) => {
        if (!mounted) return;
        const message = err instanceof Error ? err.message : '';
        if (message.includes('انتهت مهلة') || message.includes('تعذر الاتصال')) {
          setError(message);
          setAllowed(false);
        } else {
          setAllowed(false);
        }
      });
    return () => { mounted = false; };
  };

  useEffect(() => checkSession(), []);

  if (allowed === null) {
    return <div className="min-h-screen flex items-center justify-center"><LoadingSpinner /></div>;
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6" dir="rtl">
        <div className="max-w-xl w-full rounded-2xl border bg-card p-6 shadow-lg space-y-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="size-6 text-red-500 mt-1" />
            <div>
              <h1 className="text-lg font-bold">تعذر فحص جلسة الأدمن</h1>
              <p className="text-sm text-muted-foreground">الواجهة لم تستطع الوصول إلى MySQL API.</p>
            </div>
          </div>
          <pre className="text-xs bg-muted rounded-lg p-3 overflow-auto text-left whitespace-pre-wrap" dir="ltr">{error}</pre>
          <div className="rounded-lg bg-muted/60 p-3 text-xs space-y-1">
            <p>افتح:</p>
            <code dir="ltr" className="block">http://localhost:8080/api/health</code>
          </div>
          <div className="flex gap-2">
            <Button onClick={checkSession} className="gap-2"><RefreshCw className="size-4" /> إعادة المحاولة</Button>
            <Button variant="outline" onClick={() => { localStorage.removeItem('cl_auth_token'); window.location.href = '/admin/login'; }}>تسجيل دخول من جديد</Button>
          </div>
        </div>
      </div>
    );
  }

  if (!allowed) {
    return <Navigate to="/admin/login" replace />;
  }

  return <>{children}</>;
}
