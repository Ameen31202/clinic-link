import { Link } from 'react-router-dom';
import { Moon, Sun, Menu, X, Shield, PlusCircle } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { useState } from 'react';
import { Button } from '@/components/ui/button';

export default function PublicHeader() {
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 glass-card border-b">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <div className="size-9 rounded-lg bg-gradient-to-br from-[#1E88E5] to-[#4CAF50] flex items-center justify-center">
              <span className="text-white font-bold text-sm">CL</span>
            </div>
            <span className="font-bold text-lg text-foreground">Clinic Link</span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-6">
            <Link to="/" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              الرئيسية
            </Link>
            <Link to="/pricing" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              الأسعار
            </Link>
            <Link to="/patient" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              بوابة المريض
            </Link>
            <Link to="/dashboard" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              لوحة التحكم
            </Link>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={toggleTheme} className="size-9">
              {theme === 'light' ? <Moon className="size-4" /> : <Sun className="size-4" />}
            </Button>
            <Link to="/admin/login">
              <Button variant="ghost" size="sm" className="hidden sm:inline-flex gap-1.5 text-xs text-muted-foreground hover:text-foreground">
                <Shield className="size-3.5" />
                المالك
              </Button>
            </Link>
            <Link to="/register">
              <Button variant="outline" size="sm" className="hidden sm:inline-flex gap-1.5 text-xs border-primary/30 text-primary hover:bg-primary/5">
                <PlusCircle className="size-3.5" />
                سجّل عيادتك
              </Button>
            </Link>
            <Link to="/login">
              <Button size="sm" className="hidden sm:inline-flex bg-gradient-to-l from-[#1E88E5] to-[#1565C0] hover:opacity-90">
                دخول العيادة
              </Button>
            </Link>
            <Button variant="ghost" size="icon" className="md:hidden size-9" onClick={() => setMobileOpen(!mobileOpen)}>
              {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileOpen && (
          <nav className="md:hidden pb-4 pt-2 border-t animate-fade-in">
            <div className="flex flex-col gap-2">
              <Link to="/" className="px-3 py-2 rounded-lg text-sm font-medium hover:bg-muted" onClick={() => setMobileOpen(false)}>الرئيسية</Link>
              <Link to="/pricing" className="px-3 py-2 rounded-lg text-sm font-medium hover:bg-muted" onClick={() => setMobileOpen(false)}>الأسعار</Link>
              <Link to="/patient" className="px-3 py-2 rounded-lg text-sm font-medium hover:bg-muted" onClick={() => setMobileOpen(false)}>بوابة المريض</Link>
              <Link to="/dashboard" className="px-3 py-2 rounded-lg text-sm font-medium hover:bg-muted" onClick={() => setMobileOpen(false)}>لوحة التحكم</Link>
              <div className="border-t my-2" />
              <Link to="/register" className="px-3 py-2.5 rounded-lg text-sm font-semibold text-primary hover:bg-primary/5 flex items-center gap-2" onClick={() => setMobileOpen(false)}>
                <PlusCircle className="size-4" />
                سجّل عيادتك مجانًا
              </Link>
              <Link to="/login" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-muted" onClick={() => setMobileOpen(false)}>دخول العيادة</Link>
              <Link to="/admin/login" className="px-3 py-2 rounded-lg text-sm font-medium hover:bg-muted flex items-center gap-2 text-muted-foreground" onClick={() => setMobileOpen(false)}>
                <Shield className="size-3.5" />
                دخول المالك
              </Link>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
