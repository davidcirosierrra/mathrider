/** Guarda un texto como archivo en el dispositivo. */
export function downloadText(name: string, content: string): void {
  const url = URL.createObjectURL(
    new Blob([content], { type: 'application/json' })
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // Safari empieza a leerlo después de este turno
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
