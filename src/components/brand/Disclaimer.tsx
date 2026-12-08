import React from 'react';

/** Required on every public surface (market research, legal). */
export const DISCLAIMER =
  'Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.';

export const Disclaimer: React.FC<{ className?: string }> = ({ className = '' }) => (
  <p className={`m-0 text-[11px] leading-[1.5] text-faint ${className}`}>{DISCLAIMER}</p>
);
