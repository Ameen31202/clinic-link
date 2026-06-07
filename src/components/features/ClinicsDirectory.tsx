import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Search, MapPin, Phone, Mail,
  Filter, Globe, Stethoscope, ChevronDown, X, Plus, Building2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  COUNTRIES_CITIES,
  type DirectoryClinic,
} from '@/constants/clinicsDirectory';
import { useCustomSpecialties } from '@/hooks/useCustomSpecialties';
import { useToast } from '@/hooks/use-toast';
import { clinicService, type Clinic } from '@/lib/clinicService';

function mapClinicToDirectory(clinic: Clinic): DirectoryClinic {
  return {
    id: clinic.id,
    name: clinic.name,
    slug: clinic.id,
    specialty: clinic.specialty,
    country: 'العراق',
    city: clinic.city,
    phone: clinic.phone || '',
    email: clinic.email || '',
    whatsapp: clinic.phone || '',
    logoUrl: clinic.logo_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(clinic.name)}&background=1E88E5&color=fff&size=200`,
    coverUrl: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=1200&h=300&fit=crop',
    ratingAvg: 0,
    ratingCount: 0,
    doctorsCount: 0,
    isOpen: clinic.is_active,
    description: clinic.description || `عيادة ${clinic.specialty} في ${clinic.city}`,
  };
}

export default function ClinicsDirectory() {
  const { toast } = useToast();
  const { allClinicSpecialties, addSpecialty, customSpecialties } = useCustomSpecialties();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>('');
  const [selectedCity, setSelectedCity] = useState<string>('');
  const [showFilters, setShowFilters] = useState(false);
  const [showAddSpecialty, setShowAddSpecialty] = useState(false);
  const [newSpecialtyName, setNewSpecialtyName] = useState('');

  // Real clinics from database
  const [clinics, setClinics] = useState<DirectoryClinic[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadClinics();
  }, []);

  const loadClinics = async () => {
    try {
      const data = await clinicService.getAllActiveClinics();
      setClinics(data.map(mapClinicToDirectory));
    } catch (err) {
      console.error('Error loading clinics:', err);
    } finally {
      setLoading(false);
    }
  };

  const cities = COUNTRIES_CITIES['العراق'] || [];

  const handleAddSpecialty = () => {
    if (!newSpecialtyName.trim()) return;
    const added = addSpecialty(newSpecialtyName.trim());
    if (added) {
      toast({ title: 'تمت الإضافة', description: `تم إضافة تخصص "${newSpecialtyName.trim()}" بنجاح` });
      setSelectedSpecialty(newSpecialtyName.trim());
      setNewSpecialtyName('');
      setShowAddSpecialty(false);
    } else {
      toast({ variant: 'destructive', title: 'موجود مسبقًا', description: 'هذا التخصص مضاف بالفعل' });
    }
  };

  const filteredClinics = useMemo(() => {
    return clinics.filter(clinic => {
      const matchesSearch = !searchQuery ||
        clinic.name.includes(searchQuery) ||
        clinic.specialty.includes(searchQuery) ||
        clinic.city.includes(searchQuery);

      const matchesSpecialty = !selectedSpecialty || clinic.specialty === selectedSpecialty;
      const matchesCity = !selectedCity || clinic.city === selectedCity;

      return matchesSearch && matchesSpecialty && matchesCity;
    });
  }, [clinics, searchQuery, selectedSpecialty, selectedCity]);

  const activeFiltersCount = [selectedSpecialty, selectedCity].filter(Boolean).length;

  const clearFilters = () => {
    setSelectedSpecialty('');
    setSelectedCity('');
    setSearchQuery('');
  };

  return (
    <section className="py-16 lg:py-24" id="clinics-directory">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-10">
          <Badge variant="secondary" className="mb-3 text-xs gap-1.5 px-3 py-1">
            <Globe className="size-3" />
            دليل العيادات
          </Badge>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold">
            العيادات المسجّلة
          </h2>
          <p className="text-muted-foreground mt-3 max-w-xl mx-auto">
            تصفح العيادات الحقيقية المسجلة في المنصة — كل عيادة تعمل بشكل مستقل مع اشتراكها الخاص
          </p>
        </div>

        {/* Search & Filters */}
        <div className="max-w-4xl mx-auto mb-8 space-y-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 size-5 text-muted-foreground" />
            <Input
              placeholder="ابحث باسم العيادة، التخصص، أو المدينة..."
              className="h-14 pr-12 pl-4 text-base rounded-2xl border-2 focus:border-primary"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          {/* Filter Toggle */}
          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className="gap-2"
            >
              <Filter className="size-4" />
              الفلاتر
              {activeFiltersCount > 0 && (
                <Badge className="size-5 p-0 flex items-center justify-center text-[10px] bg-primary text-white">
                  {activeFiltersCount}
                </Badge>
              )}
              <ChevronDown className={`size-3.5 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
            </Button>

            <div className="flex items-center gap-2">
              {activeFiltersCount > 0 && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1.5 text-xs text-muted-foreground">
                  <X className="size-3" />
                  مسح الفلاتر
                </Button>
              )}
              <span className="text-sm text-muted-foreground">
                {filteredClinics.length} عيادة
              </span>
            </div>
          </div>

          {/* Filters Panel */}
          {showFilters && (
            <div className="p-5 rounded-2xl border bg-card animate-in fade-in slide-in-from-top-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Specialty Filter */}
                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <Stethoscope className="size-3" />
                    التخصص
                  </label>
                  <div className="flex items-center gap-2">
                    <select
                      value={selectedSpecialty}
                      onChange={e => {
                        if (e.target.value === '__add_new__') {
                          setShowAddSpecialty(true);
                        } else {
                          setSelectedSpecialty(e.target.value);
                        }
                      }}
                      className="w-full h-10 rounded-xl border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                    >
                      <option value="">جميع التخصصات</option>
                      {allClinicSpecialties.map(s => (
                        <option key={s} value={s}>{s}{customSpecialties.includes(s) ? ' ✦' : ''}</option>
                      ))}
                      <option value="__add_new__">＋ إضافة تخصص جديد...</option>
                    </select>
                  </div>

                  {/* Add custom specialty inline */}
                  {showAddSpecialty && (
                    <div className="flex items-center gap-2 mt-2 animate-in fade-in slide-in-from-top-1">
                      <Input
                        placeholder="اسم التخصص الجديد..."
                        value={newSpecialtyName}
                        onChange={e => setNewSpecialtyName(e.target.value)}
                        className="h-9 text-sm flex-1"
                        onKeyDown={e => { if (e.key === 'Enter') handleAddSpecialty(); }}
                        autoFocus
                      />
                      <Button size="sm" className="h-9 gap-1 text-xs" onClick={handleAddSpecialty}>
                        <Plus className="size-3" />
                        إضافة
                      </Button>
                      <Button size="sm" variant="ghost" className="h-9 text-xs" onClick={() => { setShowAddSpecialty(false); setNewSpecialtyName(''); }}>
                        إلغاء
                      </Button>
                    </div>
                  )}
                </div>

                {/* City Filter */}
                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <MapPin className="size-3" />
                    المحافظة
                  </label>
                  <select
                    value={selectedCity}
                    onChange={e => setSelectedCity(e.target.value)}
                    className="w-full h-10 rounded-xl border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  >
                    <option value="">جميع المحافظات</option>
                    {cities.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Active Filters Tags */}
              {activeFiltersCount > 0 && (
                <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t">
                  {selectedSpecialty && (
                    <Badge variant="secondary" className="gap-1.5 text-xs px-2.5 py-1">
                      <Stethoscope className="size-3" />
                      {selectedSpecialty}
                      <button onClick={() => setSelectedSpecialty('')}>
                        <X className="size-3 text-muted-foreground hover:text-foreground" />
                      </button>
                    </Badge>
                  )}
                  {selectedCity && (
                    <Badge variant="secondary" className="gap-1.5 text-xs px-2.5 py-1">
                      <MapPin className="size-3" />
                      {selectedCity}
                      <button onClick={() => setSelectedCity('')}>
                        <X className="size-3 text-muted-foreground hover:text-foreground" />
                      </button>
                    </Badge>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="text-center space-y-3">
              <div className="size-10 border-3 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm text-muted-foreground">جارِ تحميل العيادات...</p>
            </div>
          </div>
        ) : filteredClinics.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
            {filteredClinics.map(clinic => (
              <ClinicCard key={clinic.id} clinic={clinic} />
            ))}
          </div>
        ) : clinics.length === 0 ? (
          /* No clinics registered yet */
          <div className="text-center py-16 max-w-md mx-auto">
            <div className="size-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-5">
              <Building2 className="size-9 text-primary" />
            </div>
            <h3 className="font-bold text-xl">لا توجد عيادات مسجّلة بعد</h3>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
              كن أول عيادة تسجّل في المنصة واحصل على 14 يوم تجربة مجانية كاملة
            </p>
            <Link to="/register">
              <Button className="mt-5 gap-2 bg-gradient-to-l from-[#1E88E5] to-[#1565C0]">
                <Plus className="size-4" />
                سجّل عيادتك الآن
              </Button>
            </Link>
          </div>
        ) : (
          /* Search returned no results */
          <div className="text-center py-16 max-w-md mx-auto">
            <div className="size-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
              <Search className="size-7 text-muted-foreground" />
            </div>
            <h3 className="font-semibold text-lg">لا توجد نتائج</h3>
            <p className="text-sm text-muted-foreground mt-2">
              جرّب تغيير معايير البحث أو اختيار تخصص أو مدينة أخرى
            </p>
            <Button variant="outline" className="mt-4" onClick={clearFilters}>
              مسح جميع الفلاتر
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}

function ClinicCard({ clinic }: { clinic: DirectoryClinic }) {
  return (
    <div className="group rounded-2xl border bg-card overflow-hidden hover:shadow-lg hover:border-primary/30 transition-all duration-300">
      {/* Cover */}
      <div className="relative h-36 overflow-hidden">
        <img
          src={clinic.coverUrl}
          alt={clinic.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

        {/* Status Badge */}
        <div className="absolute top-3 left-3">
          <Badge
            className={`text-[10px] ${
              clinic.isOpen
                ? 'bg-green-500/90 text-white border-0'
                : 'bg-red-500/90 text-white border-0'
            }`}
          >
            {clinic.isOpen ? 'نشطة' : 'مجمّدة'}
          </Badge>
        </div>

        {/* Logo overlay */}
        <div className="absolute bottom-3 right-3">
          <img
            src={clinic.logoUrl}
            alt=""
            className="size-12 rounded-xl border-2 border-white shadow-md object-cover"
          />
        </div>

        {/* Location */}
        <div className="absolute bottom-3 left-3 flex items-center gap-1.5 text-white/90">
          <MapPin className="size-3" />
          <span className="text-xs font-medium">{clinic.city}</span>
        </div>
      </div>

      {/* Content */}
      <div className="p-5 space-y-3">
        {/* Name & Specialty */}
        <div>
          <h3 className="font-bold text-base group-hover:text-primary transition-colors line-clamp-1">
            {clinic.name}
          </h3>
          <div className="flex items-center gap-2 mt-1.5">
            <Badge variant="secondary" className="text-[10px] gap-1 px-2 py-0.5">
              <Stethoscope className="size-2.5" />
              {clinic.specialty}
            </Badge>
          </div>
        </div>

        {/* Description */}
        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
          {clinic.description}
        </p>

        {/* Divider */}
        <div className="border-t pt-3">
          <div className="space-y-2 text-xs text-muted-foreground">
            {clinic.phone && (
              <a href={`tel:${clinic.phone}`} className="flex items-center gap-2 hover:text-foreground transition-colors">
                <Phone className="size-4 text-primary" />
                <span dir="ltr">{clinic.phone}</span>
              </a>
            )}
            {clinic.email && (
              <a href={`mailto:${clinic.email}`} className="flex items-center gap-2 hover:text-foreground transition-colors">
                <Mail className="size-4 text-primary" />
                <span>{clinic.email}</span>
              </a>
            )}
            {clinic.city && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="size-4 text-primary" />
                <span>{clinic.city}</span>
              </div>
            )}
          </div>

          <div className="mt-3 flex justify-end">
            <Link to={`/clinic/${clinic.slug}`}>
              <Button size="sm" className="h-8 text-xs gap-1.5 bg-gradient-to-l from-[#1E88E5] to-[#1565C0]">
                زيارة الصفحة
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
