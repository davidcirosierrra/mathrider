import { useEffect, useState } from 'react';
import { useText } from '../../i18n';
import { share, type ShareResult } from '../../utils/share';
import { Button } from './Button';
import { DoneIcon, ShareIcon } from './icons';

const NOTICE_MS = 2200;

/** Comparte el juego, o lo que diga `url`. Avisa en el propio botón. */
export function ShareButton({
  message,
  url = `${window.location.origin}/`,
  size,
  isCompact,
}: {
  message: string;
  url?: string;
  size?: 'md' | 'lg';
  isCompact?: boolean;
}) {
  const text = useText();
  const [result, setResult] = useState<ShareResult | null>(null);

  useEffect(() => {
    if (!result) return;
    const timer = window.setTimeout(() => setResult(null), NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [result]);

  const onClick = async () => setResult(await share(message, url));
  const notice = result && result !== 'shared' ? text.share[result] : null;

  return (
    <Button
      icon={result === 'copied' ? DoneIcon : ShareIcon}
      size={size}
      isCompact={isCompact}
      onClick={() => void onClick()}
    >
      {notice ?? text.common.share}
    </Button>
  );
}
