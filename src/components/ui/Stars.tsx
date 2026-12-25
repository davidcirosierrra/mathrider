import { useText } from '../../i18n';
import { StarIcon } from './icons';

/** Las tres estrellas de una fase. `starClass` les da el tamaño. */
export function Stars({
  earned,
  starClass,
}: {
  earned: number;
  starClass: string;
}) {
  const text = useText();
  return (
    <span
      className="flex gap-0.5 drop-shadow-[0_1px_2px_#000]"
      role="img"
      aria-label={text.common.starsOf(earned)}
    >
      {[1, 2, 3].map((star) => (
        <StarIcon
          key={star}
          aria-hidden="true"
          className={`${starClass} ${
            star <= earned
              ? 'fill-yellow-400 text-yellow-400'
              : 'fill-black/60 text-amber-600'
          }`}
        />
      ))}
    </span>
  );
}
