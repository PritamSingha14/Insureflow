import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface ThemeToggleProps {
  compact?: boolean;
}

export function ThemeToggle({ compact = false }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="inline-flex items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-xs font-semibold text-[#111827] transition hover:bg-[#F3F4F6] dark:border-[#2A3447] dark:bg-[#141923] dark:text-white dark:hover:bg-[#1E2636]"
      aria-label={isDark ? 'Switch to Light theme' : 'Switch to Dark theme'}
      title={isDark ? 'Switch to Light theme' : 'Switch to Dark theme'}
    >
      {isDark ? (
        <Sun className="h-3.5 w-3.5 text-[#FACC15]" />
      ) : (
        <Moon className="h-3.5 w-3.5 text-[#111827]" />
      )}
      {!compact && <span>{isDark ? 'Light theme' : 'Dark theme'}</span>}
    </button>
  );
}
