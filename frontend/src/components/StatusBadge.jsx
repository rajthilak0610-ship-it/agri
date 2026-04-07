import React from 'react';

/**
 * StatusBadge - Show crop/soil/health status
 * Color-coded visual indicator
 */
export const StatusBadge = ({ 
  status = 'good', // good, warning, danger, neutral
  label,
  emoji,
  showCircle = true
}) => {
  const statusStyles = {
    good: {
      bg: 'bg-green-100',
      border: 'border-green-300',
      text: 'text-green-800',
      dot: 'bg-green-500'
    },
    warning: {
      bg: 'bg-yellow-100',
      border: 'border-yellow-300',
      text: 'text-yellow-800',
      dot: 'bg-yellow-500'
    },
    danger: {
      bg: 'bg-red-100',
      border: 'border-red-300',
      text: 'text-red-800',
      dot: 'bg-red-500'
    },
    neutral: {
      bg: 'bg-gray-100',
      border: 'border-gray-300',
      text: 'text-gray-700',
      dot: 'bg-gray-500'
    }
  };

  const style = statusStyles[status];

  return (
    <div className={`inline-flex items-center gap-3 px-6 py-3 rounded-full border-2 ${style.bg} ${style.border}`}>
      {showCircle && (
        <div className={`w-3 h-3 rounded-full ${style.dot} animate-pulse`}></div>
      )}
      {emoji && <span className="text-2xl">{emoji}</span>}
      <span className={`font-black text-base ${style.text}`}>
        {label}
      </span>
    </div>
  );
};

export default StatusBadge;
