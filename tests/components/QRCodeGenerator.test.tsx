import { render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import QRCodeGenerator from '@/components/features/QRCodeGenerator';

vi.mock('qrcode', () => ({
  default: {
    toCanvas: vi.fn().mockImplementation(async () => {
      return document.createElement('canvas');
    }),
  },
}));

describe('QRCodeGenerator', () => {
  it('renders the QR canvas and download button after generation', async () => {
    render(
      <QRCodeGenerator
        data={{
          referenceNumber: 'REF-123456',
          patientName: 'محمد علي',
          doctorName: 'د. أحمد',
          specialty: 'أسنان',
          serviceName: 'تنظيف',
          date: '2026-06-07',
          time: '10:00',
          clinicName: 'عيادة المستقبل',
          clinicCity: 'بغداد',
          clinicAddress: 'شارع النهر',
        }}
      />
    );

    expect(screen.getByText(/جارِ إنشاء رمز QR/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.queryByText(/جارِ إنشاء رمز QR/i)).not.toBeInTheDocument();
    });

    expect(document.querySelector('canvas')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /تحميل QR كصورة PNG/i })).toBeInTheDocument();
  });
});
