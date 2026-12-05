import {
  BookMarked,
  BookOpen,
  CalendarDays,
  LayoutGrid,
  type LucideIcon,
} from 'lucide-react';
import type { AppTab } from '../../types/orthodox';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

interface NavItem {
  id: AppTab;
  label: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'azi', label: 'Azi', icon: CalendarDays },
  { id: 'rugaciuni', label: 'Rugăciuni', icon: BookOpen },
  { id: 'biblie', label: 'Biblie', icon: BookMarked },
  { id: 'mai-multe', label: 'Mai multe', icon: LayoutGrid },
];

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Navigare principală"
      className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-pergament-border bg-pergament-card/95 backdrop-blur-sm dark:border-nocturn-border dark:bg-nocturn-card/95"
    >
      <div className="mx-auto grid max-w-2xl grid-cols-4">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-2 py-2 text-xs font-medium transition-colors ${
                isActive
                  ? 'text-pergament-accent dark:text-nocturn-gold'
                  : 'text-pergament-muted hover:text-pergament-text dark:text-nocturn-muted dark:hover:text-nocturn-text'
              }`}
            >
              <Icon
                className={`h-5 w-5 ${isActive ? 'stroke-[2.25]' : 'stroke-[1.75]'}`}
                aria-hidden={true}
              />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
