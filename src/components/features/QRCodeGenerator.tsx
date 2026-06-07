import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Download, QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

interface QRCodeData {
  referenceNumber: string;
  patientName: string;
  doctorName: string;
  specialty: string;
  serviceName?: string;
  date: string;
  time: string;
  clinicName: string;
  clinicCity: string;
  clinicAddress?: string;
  clinicLocation?: string;
}

interface QRCodeGeneratorProps {
  data: QRCodeData;
  size?: number;
  showDownload?: boolean;
  className?: string;
}

export default function QRCodeGenerator({ data, size = 220, showDownload = true, className = '' }: QRCodeGeneratorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isReady, setIsReady] = useState(false);
  const { toast } = useToast();

  // Build QR content string
  const qrContent = JSON.stringify({
    ref: data.referenceNumber,
    patient: data.patientName,
    doctor: data.doctorName,
    specialty: data.specialty,
    service: data.serviceName || '',
    date: data.date,
    time: data.time,
    clinic: data.clinicName,
    city: data.clinicCity,
    location: data.clinicAddress || data.clinicLocation || '',
  });

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size with padding for branding
    const padding = 40;
    const totalHeight = size + padding * 2 + 80; // extra for text
    const totalWidth = size + padding * 2;
    canvas.width = totalWidth;
    canvas.height = totalHeight;

    // Fill white background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, totalWidth, totalHeight);

    // Draw clinic name header
    ctx.fillStyle = '#1E88E5';
    ctx.font = 'bold 13px "IBM Plex Sans Arabic", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(data.clinicName, totalWidth / 2, 22);

    // Draw city
    ctx.fillStyle = '#666666';
    ctx.font = '10px "IBM Plex Sans Arabic", Arial, sans-serif';
    ctx.fillText(data.clinicCity + '، العراق', totalWidth / 2, 36);

    // Generate QR code onto a temporary canvas, then draw it
    QRCode.toCanvas(document.createElement('canvas'), qrContent, {
      width: size,
      margin: 1,
      color: { dark: '#1a1a1a', light: '#ffffff' },
      errorCorrectionLevel: 'M',
    }).then((qrCanvas: HTMLCanvasElement) => {
      // Draw QR code centered
      const qrX = (totalWidth - size) / 2;
      const qrY = padding + 8;
      ctx.drawImage(qrCanvas, qrX, qrY, size, size);

      // Draw patient name below QR
      ctx.fillStyle = '#333333';
      ctx.font = 'bold 11px "IBM Plex Sans Arabic", Arial, sans-serif';
      ctx.textAlign = 'center';
      const textY = qrY + size + 16;
      ctx.fillText(data.patientName, totalWidth / 2, textY);

      // Draw reference number
      ctx.fillStyle = '#1E88E5';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(data.referenceNumber, totalWidth / 2, textY + 18);

      // Draw date & time
      ctx.fillStyle = '#666666';
      ctx.font = '10px "IBM Plex Sans Arabic", Arial, sans-serif';
      ctx.fillText(`${data.date} — ${data.time}`, totalWidth / 2, textY + 34);

      // Draw bottom border line
      ctx.strokeStyle = '#E0E0E0';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(padding, textY + 44);
      ctx.lineTo(totalWidth - padding, textY + 44);
      ctx.stroke();

      // Powered by text
      ctx.fillStyle = '#999999';
      ctx.font = '8px Arial';
      ctx.fillText('Clinic Link', totalWidth / 2, textY + 56);

      setIsReady(true);
    }).catch((err: unknown) => {
      console.error('QR Code generation failed:', err);
    });
  }, [qrContent, size, data]);

  const handleDownload = () => {
    if (!canvasRef.current) return;
    
    const link = document.createElement('a');
    link.download = `QR-${data.referenceNumber}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();

    toast({ title: 'تم التحميل', description: 'تم تحميل رمز QR بنجاح كصورة PNG' });
  };

  return (
    <div className={`flex flex-col items-center gap-4 ${className}`}>
      <div className="p-3 rounded-xl border-2 border-dashed border-primary/20 bg-white">
        <canvas
          ref={canvasRef}
          className="block"
          style={{ maxWidth: '100%', height: 'auto' }}
        />
      </div>

      {showDownload && isReady && (
        <Button
          variant="outline"
          onClick={handleDownload}
          className="gap-2 text-sm"
        >
          <Download className="size-4" />
          تحميل QR كصورة PNG
        </Button>
      )}

      {!isReady && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <QrCode className="size-4 animate-pulse" />
          جارِ إنشاء رمز QR...
        </div>
      )}
    </div>
  );
}
