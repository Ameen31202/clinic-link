import { useState, useEffect, useCallback, useMemo } from 'react';
import { SPECIALTIES } from '@/constants/mockData';
import { CLINIC_SPECIALTIES } from '@/constants/clinicsDirectory';
import { apiDelete, apiGet, apiPost } from '@/lib/api';

interface DbSpecialty {
  id: number | string;
  name_ar: string;
  type: 'clinic' | 'doctor' | 'both';
  is_custom: boolean | number;
}

export function useCustomSpecialties() {
  const [customSpecialties, setCustomSpecialties] = useState<string[]>([]);
  const [dbSpecialties, setDbSpecialties] = useState<string[]>([]);

  const refresh = useCallback(async () => {
    try {
      const [all, custom] = await Promise.all([
        apiGet<DbSpecialty[]>('/specialties'),
        apiGet<DbSpecialty[]>('/specialties?customOnly=true'),
      ]);
      setDbSpecialties(all.map(s => s.name_ar));
      setCustomSpecialties(custom.map(s => s.name_ar));
    } catch (error) {
      console.error('Failed to load specialties from MySQL:', error);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const allSpecialties = useMemo(
    () => [...new Set([...SPECIALTIES, ...dbSpecialties, ...customSpecialties])],
    [customSpecialties, dbSpecialties]
  );
  const allClinicSpecialties = useMemo(
    () => [...new Set([...CLINIC_SPECIALTIES, ...dbSpecialties, ...customSpecialties])],
    [customSpecialties, dbSpecialties]
  );

  const addSpecialty = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return false;
    if (allSpecialties.includes(trimmed) || allClinicSpecialties.includes(trimmed)) return false;

    setCustomSpecialties(current => [...new Set([...current, trimmed])]);
    setDbSpecialties(current => [...new Set([...current, trimmed])]);
    apiPost('/specialties', { name: trimmed, type: 'both' })
      .then(refresh)
      .catch(error => console.error('Failed to save specialty to MySQL:', error));
    return true;
  }, [allSpecialties, allClinicSpecialties, refresh]);

  const removeSpecialty = useCallback((name: string) => {
    setCustomSpecialties(current => current.filter(s => s !== name));
    apiDelete(`/specialties/${encodeURIComponent(name)}`)
      .then(refresh)
      .catch(error => console.error('Failed to remove specialty from MySQL:', error));
  }, [refresh]);

  return {
    customSpecialties,
    allSpecialties,
    allClinicSpecialties,
    addSpecialty,
    removeSpecialty,
  };
}
