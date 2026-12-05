import React from 'react';
import { BarChart2, Home, LogOut, MessageSquare, Plus, User } from 'lucide-react';
import { formatCalories } from '../utils/nutrition';
import { PWAInstallButton } from './PWAInstallButton';

export type AppTab = 'today' | 'insights' | 'coach' | 'profile';

interface NavigationProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenLogMeal: () => void;
  kcalLeft: number;
  dailyGoal: number;
  userDisplayName?: string;
  userEmail?: string;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'today', label: 'Today', icon: Home },
  { id: 'insights', label: 'Insights', icon: BarChart2 },
  { id: 'coach', label: 'Coach', icon: MessageSquare },
  { id: 'profile', label: 'Profile', icon: User },
];

export function Navigation({
  activeTab,
  onSelectTab,
  onOpenLogMeal,
  kcalLeft,
  dailyGoal,
  userDisplayName,
  userEmail,
  onSignOut,
}: NavigationProps) {
  return (
    <>
      {/* Desktop Sidebar Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-[#FAF9F5] border-r border-[#E7E5DC] px-5 py-7 justify-between">
        <div>
          <div className="flex items-center gap-3 px-2 mb-8">
            <img
              src="/app-icon.png"
              alt="Tramonto AI"
              className="w-10 h-10 rounded-xl bg-black object-cover shrink-0 shadow-xs"
            />
            <div>
              <span className="font-display text-xl font-extrabold tracking-tight text-[#17261C] block leading-none">
                Tramonto{' '}
                <span className="bg-gradient-to-b from-[#ffc800] to-[#ff8a00] bg-clip-text text-transparent">
                  AI
                </span>
              </span>
              <span className="text-xs text-[#636961] mt-1 block">Nutrition Tracker</span>
            </div>
          </div>

          <nav aria-label="Primary navigation" className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#17261C] text-white'
                      : 'text-[#636961] hover:bg-[#EAE8DE]/70 hover:text-[#17261C]'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#B5E655]' : ''}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              onClick={onOpenLogMeal}
              className="w-full flex items-center justify-center gap-2 bg-[#17261C] hover:bg-[#223629] text-white font-semibold text-sm py-3.5 px-4 rounded-full transition-colors cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4 text-[#B5E655]" />
              <span>Log meal</span>
            </button>
            <PWAInstallButton variant="compact" />
          </div>
        </div>

        <div className="space-y-3">
          <div className="bg-[#F4F3EC] border border-[#E7E5DC] rounded-2xl p-4">
            <p className="text-xs text-[#636961] font-medium">Remaining today</p>
            <p className="font-display text-2xl font-bold text-[#17261C] tabular-nums mt-1">
              {formatCalories(kcalLeft)}{' '}
              <span className="text-xs font-normal text-[#636961]">kcal</span>
            </p>
            <p className="text-xs text-[#636961] tabular-nums mt-1">
              Daily target {formatCalories(dailyGoal)} kcal
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 px-2 py-1">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#17261C] truncate">
                {userDisplayName || 'Signed in'}
              </p>
              {userEmail && (
                <p className="text-[11px] text-[#636961] truncate">{userEmail}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Sign out"
              className="p-2 rounded-full text-[#636961] hover:text-[#17261C] hover:bg-[#EAE8DE] transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E7E5DC] h-[calc(72px+env(safe-area-inset-bottom,0px))] pb-[env(safe-area-inset-bottom,0px)] px-3"
      >
        <div className="max-w-md mx-auto h-[72px] grid grid-cols-5 items-center">
          {NAV_ITEMS.slice(0, 2).map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] cursor-pointer transition-colors ${
                  isActive ? 'text-[#17261C] font-semibold' : 'text-[#636961]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] leading-none whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}

          <div className="flex items-center justify-center -mt-5">
            <button
              type="button"
              onClick={onOpenLogMeal}
              aria-label="Log meal"
              className="w-14 h-14 rounded-full bg-[#17261C] hover:bg-[#223629] text-[#B5E655] flex items-center justify-center shadow-lg shadow-[#17261C]/20 active:scale-95 transition-transform cursor-pointer border-4 border-[#F4F3EC]"
            >
              <Plus className="w-6 h-6 stroke-[2.5]" />
            </button>
          </div>

          {NAV_ITEMS.slice(2).map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] cursor-pointer transition-colors ${
                  isActive ? 'text-[#17261C] font-semibold' : 'text-[#636961]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] leading-none whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
