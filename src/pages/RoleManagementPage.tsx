import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { usePermissionStore } from '../stores/permissionStore';
import { ConditionalRender } from '../components/ProtectedRoute';
import { Button } from '../components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { Plus, Trash2, Settings } from 'lucide-react';

interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: 'active' | 'inactive';
  role?: string;
}

interface UserRole {
  id: string;
  role: string;
}

export function RoleManagementPage() {
  const queryClient = useQueryClient();
  const { hasPermission } = usePermissionStore();
  const [clinicId, setClinicId] = useState('');

  // جلب المستخدمين والأدوار
  const { data: usersData, isLoading } = useQuery({
    queryKey: ['clinic-users', clinicId],
    queryFn: async () => {
      if (!clinicId) return { users: [] };
      const response = await axios.get(`/api/auth/clinic-users/${clinicId}`);
      return response.data;
    },
    enabled: !!clinicId,
  });

  // جلب معلومات الأدوار
  const { data: rolesInfo } = useQuery({
    queryKey: ['roles-info'],
    queryFn: async () => {
      const response = await axios.get('/api/auth/roles-info');
      return response.data;
    },
  });

  // إضافة دور جديد
  const addRoleMutation = useMutation({
    mutationFn: async (vars: { userId: string; role: string }) => {
      const response = await axios.post(`/api/auth/roles/${vars.userId}`, {
        clinicId,
        role: vars.role,
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clinic-users', clinicId] });
    },
  });

  // إزالة دور
  const removeRoleMutation = useMutation({
    mutationFn: async (vars: { userId: string; role: string }) => {
      const response = await axios.delete(`/api/auth/roles/${vars.userId}/${vars.role}`, {
        params: { clinicId },
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clinic-users', clinicId] });
    },
  });

  if (isLoading) return <div>جاري التحميل...</div>;

  return (
    <div className="space-y-6">
      {/* رأس الصفحة */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">إدارة الأدوار والصلاحيات</h1>
          <p className="text-gray-600 mt-2">تحكم بأدوار المستخدمين وصلاحياتهم</p>
        </div>
        <ConditionalRender permission="manage_roles">
          <Button className="gap-2">
            <Plus size={20} />
            إضافة دور جديد
          </Button>
        </ConditionalRender>
      </div>

      {/* اختيار العيادة */}
      <div className="bg-white p-6 rounded-lg shadow">
        <label className="block text-sm font-medium text-gray-700 mb-2">اختر العيادة</label>
        <Select value={clinicId} onValueChange={setClinicId}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="اختر عيادة..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="clinic-1">عيادة الأسنان</SelectItem>
            <SelectItem value="clinic-2">عيادة العيون</SelectItem>
            <SelectItem value="clinic-3">عيادة الأطفال</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* جدول المستخدمين والأدوار */}
      {clinicId && usersData?.users && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-100 border-b">
              <tr>
                <th className="px-6 py-3 text-right text-sm font-semibold">الاسم</th>
                <th className="px-6 py-3 text-right text-sm font-semibold">البريد</th>
                <th className="px-6 py-3 text-right text-sm font-semibold">الدور</th>
                <th className="px-6 py-3 text-right text-sm font-semibold">الصلاحيات</th>
                <th className="px-6 py-3 text-right text-sm font-semibold">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {usersData.users.map((user: User) => (
                <tr key={user.id} className="border-b hover:bg-gray-50">
                  <td className="px-6 py-3">
                    <div>
                      <p className="font-medium text-gray-900">{user.name}</p>
                      <p className="text-sm text-gray-500">{user.phone}</p>
                    </div>
                  </td>
                  <td className="px-6 py-3 text-sm text-gray-600">{user.email}</td>
                  <td className="px-6 py-3">
                    {user.role ? (
                      <Badge className="bg-blue-100 text-blue-800">{user.role}</Badge>
                    ) : (
                      <span className="text-gray-500">-</span>
                    )}
                  </td>
                  <td className="px-6 py-3 text-sm">
                    {user.role && rolesInfo?.rolePermissions[user.role] && (
                      <span className="text-blue-600">
                        {rolesInfo.rolePermissions[user.role].length} صلاحية
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-3">
                    <ConditionalRender permission="manage_roles">
                      <div className="flex gap-2">
                        <Select
                          value={user.role || ''}
                          onValueChange={(role) => {
                            if (user.role && role !== user.role) {
                              removeRoleMutation.mutate({ userId: user.id, role: user.role });
                              addRoleMutation.mutate({ userId: user.id, role });
                            } else if (!user.role) {
                              addRoleMutation.mutate({ userId: user.id, role });
                            }
                          }}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {rolesInfo?.roles.map((r: any) => (
                              <SelectItem key={r.role} value={r.role}>
                                {r.role}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {user.role && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => removeRoleMutation.mutate({ userId: user.id, role: user.role })}
                          >
                            <Trash2 size={18} />
                          </Button>
                        )}
                      </div>
                    </ConditionalRender>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* معلومات الأدوار والصلاحيات */}
      {rolesInfo && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rolesInfo.roles.map((roleInfo: any) => (
            <div key={roleInfo.role} className="bg-white p-4 rounded-lg shadow">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-gray-900">{roleInfo.role}</h3>
                <Badge className="text-xs">{roleInfo.permissionCount} صلاحية</Badge>
              </div>
              <p className="text-sm text-gray-600">
                {roleInfo.permissions.slice(0, 3).join(', ')}
                {roleInfo.permissions.length > 3 && '...'}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default RoleManagementPage;
