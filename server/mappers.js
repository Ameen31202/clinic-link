import { pool, query } from './db.js';
import { parseJson } from './utils.js';

export function mapUser(row) {
  if (!row) return null;
  const metadata = parseJson(row.metadata, {}) || {};
  return {
    id: row.id,
    email: row.email,
    username: metadata.username || row.full_name || row.email?.split('@')[0],
    full_name: row.full_name,
    phone: row.phone,
    avatar: row.avatar_url,
    role: row.global_role,
    status: row.status,
    user_metadata: {
      username: metadata.username || row.full_name,
      full_name: row.full_name,
      avatar_url: row.avatar_url,
      picture: row.avatar_url,
    },
  };
}

export function mapClinic(row) {
  if (!row) return null;
  const working_hours = parseJson(row.working_hours, null);
  const rawSocialLinks = parseJson(row.social_links, null);
  const social_links = rawSocialLinks ? { ...rawSocialLinks, googleMaps: rawSocialLinks.googleMaps || rawSocialLinks.google_maps || '' } : null;
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    specialty: row.specialty || row.specialty_text || '',
    specialty_text: row.specialty_text,
    city: row.city,
    address: row.address,
    phone: row.phone,
    email: row.email,
    logo_url: row.logo_url,
    cover_url: row.cover_url,
    description: row.description,
    hero_title: row.hero_title,
    hero_subtitle: row.hero_subtitle,
    about_text: row.about_text,
    owner_id: row.owner_id,
    subscription_plan: row.subscription_plan,
    subscription_start: row.subscription_start,
    subscription_end: row.subscription_end,
    is_active: row.status === 'active',
    status: row.status,
    working_hours,
    social_links,
    rating_avg: Number(row.rating_avg || 0),
    rating_count: Number(row.rating_count || 0),
    created_at: row.created_at,
  };
}

export async function getClinicRows(whereSql = '1=1', params = []) {
  return query(
    `SELECT c.*, COALESCE(s.name_ar, c.specialty_text) AS specialty,
            (SELECT JSON_ARRAYAGG(JSON_OBJECT(
              'day', wh.day_of_week,
              'startTime', TIME_FORMAT(wh.start_time, '%H:%i'),
              'endTime', TIME_FORMAT(wh.end_time, '%H:%i'),
              'isActive', wh.is_active
            )) FROM clinic_working_hours wh WHERE wh.clinic_id = c.id) AS working_hours,
            (SELECT JSON_OBJECTAGG(sl.platform, sl.url)
             FROM clinic_social_links sl WHERE sl.clinic_id = c.id AND sl.is_active = 1) AS social_links
     FROM clinics c
     LEFT JOIN specialties s ON s.id = c.specialty_id
     WHERE ${whereSql}`,
    params
  );
}

export function mapService(row) {
  return {
    id: row.id,
    clinic_id: row.clinic_id,
    name: row.name,
    type: row.type,
    description: row.description || '',
    price_range: row.price_range || '',
    price_min_iqd: row.price_min_iqd,
    price_max_iqd: row.price_max_iqd,
    duration: row.duration_minutes,
    duration_minutes: row.duration_minutes,
    is_active: !!row.is_active,
    icon: row.icon || 'Stethoscope',
    sort_order: row.sort_order || 0,
    created_at: row.created_at,
  };
}

export async function mapDoctor(row, connection = null) {
  const db = connection || pool;
  const execute = async (sql, params) => {
    const [rows] = await db.execute(sql, params);
    return rows;
  };
  const [subs, certs, services, schedule] = await Promise.all([
    execute(`SELECT name FROM doctor_sub_specialties WHERE doctor_id = ? ORDER BY name`, [row.id]),
    execute(`SELECT certification FROM doctor_certifications WHERE doctor_id = ? ORDER BY sort_order, id`, [row.id]),
    execute(`SELECT service_id FROM doctor_services WHERE doctor_id = ? AND is_active = 1`, [row.id]),
    execute(`SELECT day_of_week, start_time, end_time, is_active, slot_duration_minutes, max_patients_per_slot FROM doctor_schedule_slots WHERE doctor_id = ? ORDER BY FIELD(day_of_week,'sunday','monday','tuesday','wednesday','thursday','friday','saturday')`, [row.id]),
  ]);
  return {
    id: row.id,
    clinic_id: row.clinic_id,
    name: row.name,
    specialty: row.specialty || '',
    sub_specialties: subs.map(x => x.name),
    certifications: certs.map(x => x.certification),
    bio: row.bio || '',
    avatar_url: row.avatar_url,
    rating_avg: Number(row.rating_avg || 0),
    rating_count: Number(row.rating_count || 0),
    status: row.status,
    next_available: row.next_available,
    room_number: row.room_number,
    services: services.map(x => x.service_id),
    schedule: schedule.map(x => ({
      day: x.day_of_week,
      startTime: String(x.start_time).slice(0, 5),
      endTime: String(x.end_time).slice(0, 5),
      isActive: !!x.is_active,
      slotDurationMinutes: x.slot_duration_minutes,
      maxPatientsPerSlot: x.max_patients_per_slot,
    })),
    created_at: row.created_at,
  };
}

export function mapAppointment(row) {
  return {
    id: row.id,
    clinic_id: row.clinic_id,
    patient_id: row.patient_id,
    patient_name: row.patient_name,
    patient_phone: row.patient_phone,
    patient_email: row.patient_email,
    service_id: row.service_id,
    doctor_id: row.doctor_id,
    datetime: row.start_at,
    start_at: row.start_at,
    end_at: row.end_at,
    status: row.status,
    qr_token: row.qr_token,
    reference_number: row.reference_number,
    notes: row.notes,
    created_at: row.created_at,
  };
}
