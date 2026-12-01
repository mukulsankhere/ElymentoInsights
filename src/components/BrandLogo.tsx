import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md';
  variant?: 'default' | 'inverted';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  variant = 'default',
}) => {
  const isSmall = size === 'sm';
  const isInverted = variant === 'inverted';

  return (
    <span
      className="inline-flex items-center select-none"
      aria-label="Elymento Insights"
    >
      {/* Signature ELYMΞNTO INSIGHTS Wordmark */}
      <span className="inline-flex items-baseline gap-1.5 sm:gap-2.5 leading-none">
        <span
          className={`inline-flex items-center font-sans font-normal uppercase tracking-[0.14em] sm:tracking-[0.2em] ${
            isInverted ? 'text-white' : 'text-[#091B46]'
          } ${isSmall ? 'text-[15px] sm:text-[17px]' : 'text-[15.5px] min-[390px]:text-[17px] sm:text-[19px]'}`}
        >
          <span>ELYM</span>
          <svg
            viewBox="0 0 14 14"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className={`shrink-0 mr-[0.14em] sm:mr-[0.2em] ${
              isSmall ? 'w-[11.5px] h-[11.5px] sm:w-[12.5px] sm:h-[12.5px]' : 'w-[12px] h-[12px] sm:w-[14px] sm:h-[14px]'
            }`}
          >
            <rect
              x="0.5"
              y="0.6"
              width="13"
              height="1.55"
              fill={isInverted ? '#FFFFFF' : '#091B46'}
            />
            <rect
              x="0.5"
              y="6.22"
              width="13"
              height="1.55"
              fill={isInverted ? '#FFFFFF' : '#091B46'}
            />
            <rect
              x="0.5"
              y="11.85"
              width="13"
              height="1.55"
              fill={isInverted ? '#FFFFFF' : '#091B46'}
            />
          </svg>
          <span className="-mr-[0.14em] sm:-mr-[0.2em]">NTO</span>
        </span>
        <span
          className={`font-sans font-semibold uppercase tracking-[0.14em] sm:tracking-[0.18em] ${
            isInverted ? 'text-[#DCE7FA]' : 'text-[#2865B0]'
          } ${isSmall ? 'text-[10px] sm:text-[11px]' : 'text-[10.5px] sm:text-[12.5px]'}`}
        >
          Insights
        </span>
      </span>
    </span>
  );
};
