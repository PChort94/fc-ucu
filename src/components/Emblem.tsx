import { useAuth } from '../lib/auth';

export function Emblem({ size = 40 }: { size?: number }) {
  const { settings } = useAuth();
  return (
    <img
      className="emblem"
      src={settings.emblem_url || '/favicon.svg'}
      alt={`Емблема ${settings.team_name}`}
      width={size}
      height={size}
      style={{ width: size, height: size }}
    />
  );
}
