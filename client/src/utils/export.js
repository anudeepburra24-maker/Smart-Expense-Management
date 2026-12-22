import { api } from '../api/client';

export async function downloadReport(type, period = 'monthly') {
  const endpoint = type === 'pdf' ? '/analytics/export/pdf' : '/analytics/export/csv';
  const response = await api.get(endpoint, {
    params: { period },
    responseType: 'blob',
  });

  const mimeType = type === 'pdf' ? 'application/pdf' : 'text/csv;charset=utf-8;';
  const blob = new Blob([response.data], { type: mimeType });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `fintrack-report-${period}.${type}`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
