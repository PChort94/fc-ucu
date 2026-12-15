interface Props {
  url: string | null;
  name: string;
  size?: number;
}

export function Avatar({ url, name, size = 48 }: Props) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
  return url ? (
    <img className="avatar" src={url} alt={name} width={size} height={size} style={{ width: size, height: size }} />
  ) : (
    <div className="avatar avatar-empty" style={{ width: size, height: size, fontSize: size / 2.6 }} aria-label={name}>
      {initials || '?'}
    </div>
  );
}
