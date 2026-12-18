import React from 'react';
import { Project } from '../types';

const TONE: Record<Project['status'], { dot: string; text: string; label: string }> = {
  Ongoing: { dot: 'bg-primary', text: 'text-[#017239]', label: 'Under construction' },
  Upcoming: { dot: 'bg-ochre', text: 'text-[#80550b]', label: 'Upcoming' },
  Completed: { dot: 'bg-ink', text: 'text-ink', label: 'Completed' },
};

const StatusTag: React.FC<{ status: Project['status']; onDark?: boolean }> = ({ status, onDark }) => {
  const tone = TONE[status] || TONE.Upcoming;
  return (
    <span className={`inline-flex items-center gap-2 text-base font-medium ${onDark ? 'text-white/85' : tone.text}`}>
      <span className={`h-2.5 w-2.5 rounded-full ${onDark && status === 'Ongoing' ? 'bg-[#4fd68b]' : onDark ? 'bg-[#e9b04a]' : tone.dot}`} />
      {tone.label}
    </span>
  );
};

export default StatusTag;
