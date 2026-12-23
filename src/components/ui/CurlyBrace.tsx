/** Llave de una función a trozos; se estira a lo alto de su contenedor. */
export function CurlyBrace({ filter }: { filter?: string }) {
  return (
    <svg
      viewBox="0 0 18 100"
      preserveAspectRatio="none"
      className="absolute inset-0 h-full w-full"
      style={{ filter }}
      aria-hidden="true"
    >
      <path
        d="M 16 2 C 8 2, 8 12, 8 26 L 8 40 C 8 47, 5 50, 2 50 C 5 50, 8 53, 8 60 L 8 74 C 8 88, 8 98, 16 98"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
