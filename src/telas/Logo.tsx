export const FRENTE = 'M247 20 464 373 288 312.5 333 291 247 147 160 291 206 312.5 29 373Z';
export const ATRAS = 'M372 20 589 373 413 312.5 458 291 372 147 285 291 331 312.5 154 373Z';
export const PERNA = 'M247 20 464 373 288 312.5 333 291 247 147Z';

/** Redesenho em vetor da logo da marmoraria: os dois triângulos se entrelaçam. */
export function Logo({ grande }: { grande?: boolean }) {
  return (
    <div className={grande ? 'logo grande' : 'logo'} role="img" aria-label="Marmoraria Granitop">
      <svg viewBox="29 20 560 353" aria-hidden="true">
        <clipPath id="atras"><path d={ATRAS} /></clipPath>
        <path d={FRENTE} fill="#868686" />
        <path d={ATRAS} fill="#747474" />
        <path d={PERNA} clipPath="url(#atras)" stroke="#4f4f4f" strokeWidth="18" />
        <path d={PERNA} fill="#868686" />
      </svg>
      <span aria-hidden="true"><b>MARMORARIA</b><i>GRANITOP</i></span>
    </div>
  );
}
