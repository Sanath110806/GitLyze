import FluxLines from './FluxLines';

export function SiteBackground({ subtle = false }) {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#070709]"
    >
      {/* Subtle layered gray ambient gradients */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: [
            'radial-gradient(ellipse 80% 55% at 50% -10%, rgba(161, 161, 170, 0.16), transparent 70%)',
            'radial-gradient(ellipse 55% 45% at 85% 90%, rgba(113, 113, 122, 0.10), transparent 65%)',
            'radial-gradient(ellipse 45% 40% at 10% 70%, rgba(82, 82, 91, 0.09), transparent 65%)',
          ].join(', '),
        }}
      />

      <div className="absolute inset-0">
        <FluxLines
          colors={['#e4e4e7', '#a1a1aa', '#ffffff']}
          speed={0.5}
          scale={1.6}
          turbulence={1}
          fluidity={0.12}
          rimWidth={0.2}
          sharpness={2.4}
          shimmer={1.4}
          glow={2}
          lineWidth={1}
          flowDirection="down"
          opacity={subtle ? 0.35 : 0.85}
          mouseInteraction
          clickSwirl
        />
      </div>

      {/* Subtle readability scrim */}
      <div
        className={`absolute inset-0 ${
          subtle
            ? 'bg-gradient-to-b from-[#070709]/65 via-[#070709]/55 to-[#070709]/80'
            : 'bg-gradient-to-b from-[#070709]/25 via-transparent to-[#070709]/55'
        }`}
      />
    </div>
  );
}
