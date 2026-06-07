import { Link } from 'react-router-dom';
import { Heart, Shield } from 'lucide-react';

export default function PublicFooter() {
  return (
    <footer className="border-t bg-card">
      <div className="w-full px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="size-9 rounded-lg bg-gradient-to-br from-[#1E88E5] to-[#4CAF50] flex items-center justify-center">
                <span className="text-white font-bold text-sm">CL</span>
              </div>
              <span className="font-bold text-lg">Clinic Link</span>
            </div>
            <p className="text-sm text-muted-foreground max-w-md leading-relaxed">
              منصة SaaS طبية متكاملة لإدارة العيادات. نوفر حلولًا ذكية لحجز المواعيد، بناء صفحات احترافية، وإدارة العمليات اليومية بكفاءة.
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="font-semibold text-sm mb-3">المنصة</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link to="/pricing" className="hover:text-foreground transition-colors">الأسعار</Link></li>
              <li><Link to="/dashboard" className="hover:text-foreground transition-colors">لوحة التحكم</Link></li>
              <li><Link to="/" className="hover:text-foreground transition-colors">المميزات</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-3">الدعم</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><span className="hover:text-foreground transition-colors cursor-pointer">مركز المساعدة</span></li>
              <li><span className="hover:text-foreground transition-colors cursor-pointer">تواصل معنا</span></li>
              <li><span className="hover:text-foreground transition-colors cursor-pointer">سياسة الخصوصية</span></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-muted-foreground">
            © 2024 Clinic Link. جميع الحقوق محفوظة.
          </p>
          <div className="flex items-center gap-4">
            <Link to="/admin/login" className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
              <Shield className="size-3" />
              دخول المالك
            </Link>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              صُنع بـ <Heart className="size-3 text-red-500 fill-red-500" /> في العراق
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
