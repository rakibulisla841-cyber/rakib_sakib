import React from 'react';
import { ORG_NAME } from '../types/org';

interface OrgEmblemProps {
  size?: number;
  className?: string;
}

/**
 * Official circular logo emblem for পুরাইকাটি–গোপালপুর আল-ইত্তিহাদ যুব সংঘ
 */
export const OrgEmblem: React.FC<OrgEmblemProps> = ({ size = 120, className = '' }) => {
  return (
    <img
      src="/org-logo.png"
      alt={`${ORG_NAME} লোগো`}
      width={size}
      height={size}
      draggable={false}
      style={{ width: size, height: size }}
      className={`rounded-full object-contain select-none shrink-0 ${className}`}
    />
  );
};
