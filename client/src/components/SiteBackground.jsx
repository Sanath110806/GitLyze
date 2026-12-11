import { useState } from 'react';
import AeroShards from './AeroShards';

export function SiteBackground({ subtle = false }) {
  const [gpuFailed, setGpuFailed] = useState(false);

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
            'radial-gradient(ellipse 80% 55% at 50% -10%, rgba(161, 161, 170, 0.14), transparent 70%)',
            'radial-gradient(ellipse 55% 45% at 85% 90%, rgba(113, 113, 122, 0.09), transparent 65%)',
            'radial-gradient(ellipse 45% 40% at 10% 70%, rgba(82, 82, 91, 0.08), transparent 65%)',
          ].join(', '),
        }}
      />

      {!gpuFailed && (
        <div
          className={`absolute inset-0 transition-opacity duration-700 ${
            subtle ? 'opacity-40' : 'opacity-90'
          }`}
        >
          <AeroShards
            shardColor="#63636e"
            accentColor="#d4d4d8"
            backgroundColor="transparent"
            placement="full"
            material="glass"
            markers="plus"
            count={1100}
            depthOfField={0.75}
            glow={0.28}
            grain={0.05}
            vignette={0.35}
            mouseInteraction
            pulseOnClick
            holdToGather
            onError={() => setGpuFailed(true)}
          />
        </div>
      )}

      {/* Subtle readability scrim */}
      <div
        className={`absolute inset-0 ${
          subtle
            ? 'bg-gradient-to-b from-[#070709]/65 via-[#070709]/55 to-[#070709]/80'
            : 'bg-gradient-to-b from-[#070709]/35 via-transparent to-[#070709]/65'
        }`}
      />
    </div>
  );
}
