
import React from 'react';

// This is a generic interface for the component's internal use.
// It ensures any option passed has the minimum required properties.
interface SelectableOption {
  id: string;
  label: string;
  // FIX: Added description property to match all option types.
  description: string;
  icon?: React.FC<{ className?: string }>;
}

interface FeetSelectorProps<T extends SelectableOption> {
  options: readonly T[]; // Use readonly for immutable props
  selected: T;
  onSelect: (option: T) => void;
  gridCols?: string;
}

// Use a generic function component for better type inference with generics.
// This removes the need for `any` and provides strong type safety.
export function FeetSelector<T extends SelectableOption>({
  options,
  selected,
  onSelect,
  gridCols = 'grid-cols-3',
}: FeetSelectorProps<T>) {
  return (
    <div className={`grid ${gridCols} gap-3`}>
      {options.map((option) => {
        const IconComponent = option.icon;
        return (
            <button
            key={option.id}
            onClick={() => onSelect(option)}
            type="button" // Explicitly set button type for non-submitting buttons
            aria-pressed={selected.id === option.id} // Accessibility: indicates which button in the group is active
            className={`px-3 py-3 text-sm font-semibold rounded-lg border-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 flex flex-col items-center justify-center text-center ${
                IconComponent ? 'gap-2' : ''
            } ${
                selected.id === option.id
                ? 'bg-indigo-600 text-white border-indigo-600 shadow'
                : 'bg-white text-gray-700 border-gray-300 hover:border-indigo-400 hover:text-indigo-500'
            }`}
            >
            {IconComponent && <IconComponent className="h-8 w-8" />}
            <span>{option.label}</span>
            </button>
        );
    })}
    </div>
  );
}
