export function formatRecordTime(seconds: number | undefined): string {
  if (seconds === undefined || !Number.isFinite(seconds)) return '--:--';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  if (mins > 0) return `${pad(mins)}:${pad(secs)}`;
  return `${pad(secs)}.${Math.floor((seconds % 1) * 10)}s`;
}
