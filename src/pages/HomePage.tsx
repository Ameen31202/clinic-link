import PublicHeader from '@/components/layout/PublicHeader';
import PublicFooter from '@/components/layout/PublicFooter';
import HeroSection from '@/components/features/HeroSection';
import FeaturesGrid from '@/components/features/FeaturesGrid';
import ClinicsDirectory from '@/components/features/ClinicsDirectory';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <PublicHeader />
      <main className="flex-1">
        <HeroSection />
        <ClinicsDirectory />
        <FeaturesGrid />

        {/* CTA Section */}
        <section className="py-16 lg:py-24">
          <div className="w-full px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-l from-[#1E88E5] to-[#1565C0] p-8 sm:p-12 lg:p-16 text-white">
              <div className="absolute top-0 left-0 size-64 bg-white/5 rounded-full -translate-x-1/2 -translate-y-1/2" />
              <div className="absolute bottom-0 right-0 size-96 bg-white/5 rounded-full translate-x-1/3 translate-y-1/3" />
              <div className="relative text-center space-y-5">
                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-balance">
                  ابدأ رحلة التحول الرقمي لعيادتك اليوم
                </h2>
                <p className="text-white/80 max-w-xl mx-auto text-pretty">
                  انضم لأكثر من 320 عيادة عراقية تستخدم Clinic Link لإدارة عملياتها بكفاءة وزيادة حجوزاتها
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <Link to="/register">
                    <Button size="lg" className="bg-white text-[#1E88E5] hover:bg-white/90 gap-2">
                      سجّل عيادتك مجانًا
                      <ArrowLeft className="size-4" />
                    </Button>
                  </Link>
                  <Link to="/pricing">
                    <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10">
                      اطّلع على الأسعار
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
