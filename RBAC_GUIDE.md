# نظام الصلاحيات والأدوار (RBAC) - دليل شامل

## 📋 نظرة عامة

تم بناء نظام RBAC متقدم (Role-Based Access Control) يسمح بـ:
- ✅ إدارة دقيقة للصلاحيات والأدوار
- ✅ تسجيل جميع الإجراءات (Audit Log)
- ✅ دعم أدوار متعددة لكل مستخدم
- ✅ صلاحيات مخصصة إضافية
- ✅ حماية الراوتات والـ API

---

## 🎯 الأدوار الرئيسية

| الدور | الوصف | الصلاحيات |
|--------|--------|-----------|
| **admin** | مسؤول النظام الكامل | جميع الصلاحيات |
| **clinic_admin** | مدير العيادة | إدارة عيادته بالكامل |
| **doctor** | الطبيب | إدارة مرضاه والملفات الطبية |
| **receptionist** | المستقبل | الحجز والتسجيل |
| **patient** | المريض | عرض ملفه الشخصي فقط |

---

## 🔑 الصلاحيات الرئيسية

### إدارة العيادات
```
- create_clinic
- edit_clinic
- delete_clinic
- view_clinics
```

### إدارة الأطباء
```
- create_doctor
- edit_doctor
- delete_doctor
- view_doctors
- manage_schedule
```

### إدارة المرضى
```
- create_patient
- edit_patient
- delete_patient
- view_patients
- view_patient_records
```

### إدارة المواعيد
```
- create_appointment
- edit_appointment
- cancel_appointment
- view_appointments
```

### الملفات الطبية
```
- create_prescription
- edit_prescription
- view_prescriptions
- create_medical_record
- edit_medical_record
- view_medical_records
```

### المالية
```
- view_invoices
- create_invoice
- view_payments
- view_analytics
```

### الإدارة
```
- manage_users
- manage_roles
- view_audit_log
- view_settings
- edit_settings
```

---

## 🚀 الاستخدام في الـ Backend

### 1. التحقق من الصلاحية في Route

```javascript
import { requireAuth, requirePermission } from '../middleware/rbac.middleware.js';
import { PERMISSIONS } from '../auth/rbac.js';

// التحقق من صلاحية واحدة
router.get('/patients', 
  requireAuth, 
  requirePermission(PERMISSIONS.VIEW_PATIENTS),
  async (req, res) => {
    // المستخدم لديه صلاحية view_patients
  }
);

// التحقق من عدة صلاحيات (واحدة على الأقل)
router.post('/patients',
  requireAuth,
  requireAnyPermission([PERMISSIONS.CREATE_PATIENT, PERMISSIONS.CREATE_APPOINTMENT]),
  async (req, res) => {
    // المستخدم لديه واحدة من الصلاحيات
  }
);

// التحقق من جميع الصلاحيات
router.delete('/patients/:id',
  requireAuth,
  requireAllPermissions([PERMISSIONS.DELETE_PATIENT, PERMISSIONS.VIEW_AUDIT_LOG]),
  async (req, res) => {
    // المستخدم لديه جميع الصلاحيات
  }
);
```

### 2. إضافة دور للمستخدم

```javascript
import { addUserRole } from '../auth/rbac.js';

// إضافة دور 'doctor' للمستخدم في عيادة معينة
await addUserRole(userId, clinicId, 'doctor');

// إضافة دور 'admin' بدون تحديد عيادة
await addUserRole(userId, null, 'admin');
```

### 3. التحقق من الصلاحيات داخل Handler

```javascript
import { hasPermission, getUserPermissions } from '../auth/rbac.js';

router.get('/protected', requireAuth, async (req, res) => {
  // التحقق من صلاحية معينة
  const canView = await hasPermission(req.user.id, 'view_patients', clinicId);
  
  if (!canView) {
    return res.status(403).json({ error: 'Permission denied' });
  }

  // الحصول على جميع الصلاحيات
  const permissions = await getUserPermissions(req.user.id, clinicId);
  console.log('User permissions:', permissions);
});
```

### 4. تسجيل الإجراءات (Audit Log)

```javascript
import { logAudit } from '../auth/rbac.js';

router.post('/patients', async (req, res) => {
  // إنشاء مريض جديد
  const patientId = 'new-patient-id';

  // تسجيل الإجراء
  await logAudit(
    req.user.id,           // المستخدم الذي قام بالإجراء
    clinicId,              // العيادة
    'CREATE',              // نوع الإجراء
    'Patient',             // نوع المورد
    patientId,             // معرف المورد
    null,                  // القيم القديمة
    req.body,              // القيم الجديدة
    req                    // الطلب (لتسجيل IP و user agent)
  );
});
```

---

## 🎨 الاستخدام في الـ Frontend

### 1. استخدام Hook `usePermissions`

```javascript
import { usePermissions } from '../hooks/usePermissions';

function MyComponent() {
  const { permissions, hasPermission, hasAnyPermission, isLoading } = usePermissions();

  if (isLoading) return <div>جاري التحميل...</div>;

  return (
    <>
      {hasPermission('view_patients') && <PatientsList />}
      
      {hasAnyPermission(['create_patient', 'edit_patient']) && (
        <CreatePatientButton />
      )}
    </>
  );
}
```

### 2. استخدام Hook `useUserRole`

```javascript
import { useUserRole } from '../hooks/usePermissions';

function DoctorPanel() {
  const { role, isDoctor, isAdmin } = useUserRole();

  return (
    <div>
      <h1>مرحباً {isDoctor ? 'بالطبيب' : 'بالإدارة'}</h1>
      {isDoctor && <DoctorTools />}
      {isAdmin && <AdminTools />}
    </div>
  );
}
```

### 3. استخدام Permission Gate Component

```javascript
import { PermissionGate } from '../hooks/usePermissions';

function Dashboard() {
  return (
    <>
      <PermissionGate permission="view_patients">
        <PatientSection />
      </PermissionGate>

      {/* التحقق من صلاحية واحدة من عدة */}
      <PermissionGate 
        permissions={['create_appointment', 'edit_appointment']} 
        require="any"
      >
        <AppointmentTools />
      </PermissionGate>

      {/* التحقق من جميع الصلاحيات */}
      <PermissionGate 
        permissions={['view_analytics', 'view_invoices']} 
        require="all"
      >
        <ReportingTools />
      </PermissionGate>

      {/* مع fallback */}
      <PermissionGate 
        permission="delete_patient"
        fallback={<div>ليس لديك صلاحية حذف المرضى</div>}
      >
        <DeletePatientButton />
      </PermissionGate>
    </>
  );
}
```

### 4. استخدام Zustand Store

```javascript
import { usePermissionStore } from '../stores/permissionStore';

function Header() {
  const { 
    hasPermission, 
    role, 
    isAdmin, 
    isDoctor,
    reset 
  } = usePermissionStore();

  const handleLogout = () => {
    reset(); // إعادة تعيين الصلاحيات عند تسجيل الخروج
  };

  return (
    <header>
      {isAdmin && <AdminMenu />}
      {isDoctor && <DoctorMenu />}
      
      {hasPermission('manage_users') && (
        <Link to="/admin/users">إدارة المستخدمين</Link>
      )}

      <button onClick={handleLogout}>تسجيل خروج</button>
    </header>
  );
}
```

### 5. حماية الراوتات

```javascript
import { ProtectedRoute, RoleProtectedRoute } from '../components/ProtectedRoute';

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      
      {/* حماية بناءً على صلاحية */}
      <Route 
        path="/patients" 
        element={
          <ProtectedRoute permission="view_patients">
            <PatientsPage />
          </ProtectedRoute>
        } 
      />

      {/* حماية بناءً على دور */}
      <Route 
        path="/admin" 
        element={
          <RoleProtectedRoute role="admin">
            <AdminPage />
          </RoleProtectedRoute>
        } 
      />

      {/* حماية بعدة صلاحيات */}
      <Route 
        path="/doctor-patients" 
        element={
          <ProtectedRoute 
            permissions={['view_patients', 'view_medical_records']}
            require="all"
          >
            <DoctorPatientsPage />
          </ProtectedRoute>
        } 
      />

      <Route path="/access-denied" element={<AccessDeniedPage />} />
    </Routes>
  );
}
```

### 6. Conditional Rendering

```javascript
import { ConditionalRender, RoleConditionalRender } from '../components/ProtectedRoute';

function Settings() {
  return (
    <div>
      <ConditionalRender permission="view_settings">
        <SettingsPanel />
      </ConditionalRender>

      <RoleConditionalRender role="admin">
        <AdminSettingsPanel />
      </RoleConditionalRender>

      {/* عدة شروط */}
      <ConditionalRender 
        permissions={['create_patient', 'edit_patient']}
        require="any"
      >
        <PatientManagementTools />
      </ConditionalRender>
    </div>
  );
}
```

---

## 📊 API Endpoints

### جلب الصلاحيات
```
GET /api/auth/permissions?clinicId=<clinic-id>
```

**الرد:**
```json
{
  "permissions": ["view_patients", "create_appointment"],
  "permissionCount": 2
}
```

### جلب الدور
```
GET /api/auth/role?clinicId=<clinic-id>
```

**الرد:**
```json
{
  "role": "doctor",
  "permissions": [...],
  "permissionCount": 15
}
```

### إضافة دور
```
POST /api/auth/roles/:userId
{
  "clinicId": "clinic-123",
  "role": "doctor"
}
```

### إزالة دور
```
DELETE /api/auth/roles/:userId/:role?clinicId=<clinic-id>
```

### جلب سجل التدقيق
```
GET /api/auth/audit-log?clinicId=<clinic-id>&action=<action>&userId=<user-id>
```

### جلب معلومات الأدوار
```
GET /api/auth/roles-info
```

### جلب مستخدمي العيادة
```
GET /api/auth/clinic-users/:clinicId
```

---

## 🔒 أفضل الممارسات الأمان

### 1. التحقق دائماً على الـ Backend
```javascript
// ✅ صحيح
router.delete('/patients/:id', requireAuth, requirePermission(PERMISSIONS.DELETE_PATIENT), handler);

// ❌ خطأ - الاعتماد فقط على الـ Frontend
router.delete('/patients/:id', handler);
```

### 2. حفظ البيانات الحساسة
```javascript
// ✅ صحيح
const permissions = await getUserPermissions(req.user.id, clinicId);
const canDelete = permissions.includes(PERMISSIONS.DELETE_PATIENT);

// ❌ خطأ - الاعتماد على بيانات من الـ Frontend
const canDelete = req.body.hasDeletePermission;
```

### 3. تسجيل الإجراءات الحساسة
```javascript
// تسجيل حذف المريض
await logAudit(req.user.id, clinicId, 'DELETE', 'Patient', patientId, oldData, null, req);

// تسجيل تغيير الأدوار
await logAudit(req.user.id, clinicId, 'UPDATE', 'UserRole', userId, { role: oldRole }, { role: newRole }, req);
```

---

## 📈 التطوير المستقبلي

- [ ] إضافة صلاحيات ديناميكية (Custom Permissions)
- [ ] نظام الموافقات متعدد المستويات
- [ ] تحديد مستويات الوصول حسب المستشفى/الفرع
- [ ] إدارة الفترات الزمنية للصلاحيات
- [ ] تصدير سجل التدقيق إلى PDF
- [ ] لوحة تحكم مرئية لإدارة الأدوار

---

## 📞 للمزيد من المساعدة

راجع الملفات:
- `server/auth/rbac.js` - منطق RBAC الأساسي
- `server/middleware/rbac.middleware.js` - Middleware المحمي
- `src/hooks/usePermissions.ts` - React Hooks
- `src/stores/permissionStore.ts` - Zustand Store
- `src/components/ProtectedRoute.tsx` - Route Protection Components
