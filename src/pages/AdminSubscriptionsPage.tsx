import { Link } from 'react-router-dom';
import { ArrowLeft, Crown, Moon, Sun, LogOut, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/hooks/useTheme';
import { useNavigate } from 'react-router-dom';
import SubscriptionManagement from '@/components/features/SubscriptionManagement';
import { adminService } from '@/lib/adminService';

export default function AdminSubscriptionsPage() {
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await adminService.logout();
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      {/* Top Bar */}
      <header className="sticky top-0 z-50 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <Link to="/admin" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="size-4" />
              العودة للوحة
            </Link>
            <div className="h-5 w-px bg-border" />
            <div className="flex items-center gap-2">
              <div className="size-8 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center">
                <Crown className="size-4 text-white" />
              </div>
              <div>
                <h1 className="text-sm font-bold">إدارة الاشتراكات</h1>
                <p className="text-[10px] text-muted-foreground">تحكم بحالة ومدة جميع الاشتراكات</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="size-8" onClick={toggleTheme}>
              {theme === 'light' ? <Moon className="size-3.5" /> : <Sun className="size-3.5" />}
            </Button>
            <Link to="/admin/settings">
              <Button variant="ghost" size="sm" className="gap-1.5 text-xs">
                <Settings className="size-3.5" />
              </Button>
            </Link>
            <Button variant="ghost" size="sm" className="gap-1.5 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20" onClick={handleLogout}>
              <LogOut className="size-3.5" />
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-6">
        <SubscriptionManagement />
      </div>
    </div>
  );
}
