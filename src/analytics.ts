import { inject } from '@vercel/analytics';

/**
 * Visitas, sin cookies ni datos personales. La dirección va sin lo que cuelga
 * detrás: un puente compartido es de quien lo manda.
 */
export function startAnalytics(): void {
  if (!import.meta.env.PROD) return;
  inject({
    beforeSend: (event) => ({ ...event, url: event.url.split('#')[0]! }),
  });
}
