import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, CalendarDays, Users, Stethoscope,
  FileText, Settings, Bell, LogOut, Moon, Sun, BarChart3, MessageSquare, Monitor
} from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import ClinicSwitcher from '@/components/features/ClinicSwitcher';

const navItems = [
  { path: '/dashboard', label: 'نظرة عامة', icon: LayoutDashboard },
  { path: '/dashboard/appointments', label: 'المواعيد', icon: CalendarDays },
  { path: '/dashboard/queue', label: 'الطابور والبث', icon: Monitor },
  { path: '/dashboard/doctors', label: 'الأطباء', icon: Users },
  { path: '/dashboard/services', label: 'الخدمات', icon: Stethoscope },
  { path: '/dashboard/content', label: 'المحتوى', icon: FileText },
  { path: '/dashboard/analytics', label: 'التحليلات', icon: BarChart3 },
  { path: '/dashboard/whatsapp', label: 'إشعارات الواتساب', icon: MessageSquare },
  { path: '/dashboard/settings', label: 'الإعدادات', icon: Settings },
];

export default function DashboardSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <aside className="w-64 min-h-screen bg-sidebar border-l flex flex-col">
      {/* Logo */}
      <div className="p-5 border-b border-sidebar-border">
        <Link to="/" className="flex items-center gap-2">
          <div className="size-8 rounded-lg bg-gradient-to-br from-[#1E88E5] to-[#4CAF50] flex items-center justify-center">
            <span className="text-white font-bold text-xs">CL</span>
          </div>
          <span className="font-bold text-sidebar-foreground">Clinic Link</span>
        </Link>
      </div>

      {/* Clinic Switcher */}
      <div className="border-b border-sidebar-border">
        <ClinicSwitcher />
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1">
        {navItems.map(item => {
          const isActive = location.pathname === item.path ||
            (item.path !== '/dashboard' && location.pathname.startsWith(item.path));
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-sidebar-accent text-sidebar-primary'
                  : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground'
              }`}
            >
              <item.icon className="size-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="p-3 border-t border-sidebar-border space-y-1">
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-3 text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"
          onClick={toggleTheme}
        >
          {theme === 'light' ? <Moon className="size-4" /> : <Sun className="size-4" />}
          {theme === 'light' ? 'الوضع الليلي' : 'الوضع النهاري'}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-3 text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"
        >
          <Bell className="size-4" />
          الإشعارات
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-3 text-red-400 hover:text-red-300 hover:bg-red-900/20"
          onClick={handleLogout}
        >
          <LogOut className="size-4" />
          تسجيل الخروج
        </Button>
      </div>
    </aside>
  );
}
