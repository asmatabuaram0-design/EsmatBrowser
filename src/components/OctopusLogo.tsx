export default function OctopusLogo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="shrink-0">
      <defs>
        <linearGradient id="octG" x1="0" y1="0" x2="64" y2="64">
          <stop offset="0%" stopColor="#1890FF" /><stop offset="100%" stopColor="#0050B3" />
        </linearGradient>
      </defs>
      <path d="M32 6C20 6 12 16 12 28c0 3 .5 5.5 1.5 8-.8 2.5-2.5 5-2.5 8 0 1.5 1.5 2.5 3 1.5 2-1.3 3.5-3.5 4.5-6 1 1.2 2.2 2.2 3.5 3-.5 2.8-1.5 5.5-1.5 8.5 0 1.7 2 2.7 3.5 1.5 1.8-1.5 3-3.8 3.8-6.2 1.2.3 2.5.5 3.7.5s2.5-.2 3.7-.5c.8 2.4 2 4.7 3.8 6.2 1.5 1.2 3.5.2 3.5-1.5 0-3-1-5.7-1.5-8.5 1.3-.8 2.5-1.8 3.5-3 1 2.5 2.5 4.7 4.5 6 1.5 1 3-.5 3-1.5 0-3-1.7-5.5-2.5-8 1-2.5 1.5-5 1.5-8C52 16 44 6 32 6Z" fill="url(#octG)" />
      <circle cx="24" cy="26" r="4" fill="#0B0F19" /><circle cx="40" cy="26" r="4" fill="#0B0F19" />
      <circle cx="25.2" cy="24.8" r="1.4" fill="white" /><circle cx="41.2" cy="24.8" r="1.4" fill="white" />
      <path d="M27 35c1.5 1.8 3.2 2.7 5 2.7s3.5-.9 5-2.7" stroke="#0B0F19" strokeWidth="2" strokeLinecap="round" fill="none" />
      <circle cx="19" cy="33" r="2.2" fill="#69C0FF" opacity=".7" /><circle cx="45" cy="33" r="2.2" fill="#69C0FF" opacity=".7" />
    </svg>
  );
}
