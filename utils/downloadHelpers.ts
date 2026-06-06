import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export interface DownloadOptions {
  fileName: string;
  orientation?: 'portrait' | 'landscape';
  backgroundColor?: string | null;
}

export const downloadAsPNG = async (
  element: HTMLElement,
  options: DownloadOptions
): Promise<void> => {
  const canvas = await html2canvas(element, {
    scale: 2,
    backgroundColor: options.backgroundColor ?? null,
  });
  const image = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = image;
  link.download = `${options.fileName.replace(/\s+/g, '_')}.png`;
  link.click();
};

export const downloadAsPDF = async (
  element: HTMLElement,
  options: DownloadOptions
): Promise<void> => {
  const canvas = await html2canvas(element, {
    scale: 2,
    backgroundColor: options.backgroundColor ?? '#ffffff',
  });
  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({
    orientation: options.orientation || 'portrait',
    unit: 'px',
    format: [canvas.width, canvas.height],
  });
  pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
  pdf.save(`${options.fileName.replace(/\s+/g, '_')}.pdf`);
};
