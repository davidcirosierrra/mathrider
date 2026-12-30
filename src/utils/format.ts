export function formatRecordTime(seconds: number | undefined): string {
  if (seconds === undefined || !Number.isFinite(seconds)) return '--:--';
  // Se redondea como el crono de la partida, y antes de separar los minutos:
  // 59,96 es 01:00, no 60.0
  const rounded = seconds.toFixed(1);
  const total = Number(rounded);
  if (total < 60) return `${rounded.padStart(4, '0')}s`;
  const pad = (n: number) => String(Math.floor(n)).padStart(2, '0');
  return `${pad(total / 60)}:${pad(total % 60)}`;
}
