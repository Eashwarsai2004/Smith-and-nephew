import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

/**
 * Captures a DOM element and saves it as a PDF.
 * Perfect for capturing dashboard reports and charts visually.
 */
export async function exportDivToPdf(elementId: string, filename: string = 'dashboard-report.pdf') {
  const element = document.getElementById(elementId);
  if (!element) {
    console.error(`Element with ID ${elementId} not found`);
    return;
  }

  try {
    // Save current theme details to restore later
    const isDark = document.documentElement.classList.contains('dark');
    
    // Temporarily switch dark-mode elements to light background for printing if desired,
    // but standard canvas capture retains active view styling.
    const canvas = await html2canvas(element, {
      scale: 2, // High resolution
      useCORS: true,
      logging: false,
      backgroundColor: isDark ? '#0f172a' : '#ffffff' // Maintain background harmony
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'px',
      format: [canvas.width / 2, canvas.height / 2] // Scale back to standard size
    });

    pdf.addImage(imgData, 'PNG', 0, 0, canvas.width / 2, canvas.height / 2);
    pdf.save(filename);
  } catch (err) {
    console.error('PDF generation error:', err);
  }
}

/**
 * Downloads JSON structured data array as CSV.
 * Highly compatible and robust, runs directly in browser.
 */
export function exportDataToCsv(data: any[], headers: string[], filename: string = 'export.csv') {
  if (!data || data.length === 0) {
    console.warn('No data available for CSV export');
    return;
  }

  // Create CSV rows
  const csvRows = [];
  
  // Headers row
  csvRows.push(headers.map(h => `"${h.replace(/"/g, '""')}"`).join(','));

  // Data rows
  for (const row of data) {
    const values = Object.values(row).map(val => {
      const stringVal = val === null || val === undefined ? '' : String(val);
      return `"${stringVal.replace(/"/g, '""')}"`;
    });
    csvRows.push(values.join(','));
  }

  // Generate Blob and download
  const csvContent = '\uFEFF' + csvRows.join('\n'); // Add UTF-8 BOM for Excel compatibility
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
