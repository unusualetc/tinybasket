import React from 'react';

interface WaveDividerProps {
  fill?: string;
  bg?: string;
  flip?: boolean;
  variant?: 'gentle' | 'scallop' | 'organic';
  className?: string;
}

/**
 * Organic wavy section separator inspired by the reference website's playful
 * paper-cut transitions between cream, yellow, pink, navy, and purple sections.
 */
export const WaveDivider: React.FC<WaveDividerProps> = ({
  fill = '#FFF7E8',
  bg = 'transparent',
  flip = false,
  variant = 'gentle',
  className = '',
}) => {
  const pathByVariant = {
    gentle:
      'M0,32 C180,68 360,4 540,34 C720,64 900,10 1080,36 C1260,62 1350,22 1440,32 L1440,72 L0,72 Z',
    scallop:
      'M0,38 C120,8 240,8 360,38 C480,66 600,8 720,38 C840,66 960,8 1080,38 C1200,66 1320,8 1440,38 L1440,72 L0,72 Z',
    organic:
      'M0,24 C220,64 420,6 680,38 C940,70 1180,12 1440,36 L1440,72 L0,72 Z',
  };

  return (
    <div
      style={{ backgroundColor: bg }}
      className={`w-full overflow-hidden leading-none select-none pointer-events-none ${
        flip ? 'rotate-180' : ''
      } ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 72"
        preserveAspectRatio="none"
        className="w-full h-8 sm:h-11 md:h-14 block"
      >
        <path d={pathByVariant[variant]} fill={fill} />
      </svg>
    </div>
  );
};
