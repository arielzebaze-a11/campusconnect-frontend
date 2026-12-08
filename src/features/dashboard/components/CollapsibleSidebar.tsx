import React from 'react';
import { Menu, LogOut, type LucideIcon } from 'lucide-react';

export interface ISidebarNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: string;
  hasNotificationDot?: boolean;
  dividerBefore?: boolean;
}

interface ICollapsibleSidebarProps {
  items: ISidebarNavItem[];
  activeId: string;
  expanded: boolean;
  onToggleExpand: () => void;
  onSelect: (id: string) => void;
  onLogout: () => void;
  roleTitle: string;
}

export const CollapsibleSidebar: React.FC<ICollapsibleSidebarProps> = ({
  items,
  activeId,
  expanded,
  onToggleExpand,
  onSelect,
  onLogout,
  roleTitle,
}) => {
  return (
    <>
      {/* Fond sombre sur mobile uniquement quand le menu est déplié */}
      {expanded && (
        <div
          onClick={onToggleExpand}
          className="fixed inset-0 z-30 bg-slate-950/40 backdrop-blur-[1px] lg:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Navigation principale"
        className={`fixed top-0 left-0 z-40 h-screen bg-white border-r border-slate-200 flex flex-col transition-all duration-200 ease-in-out select-none ${
          expanded ? 'w-64 shadow-xl lg:shadow-none' : 'w-16'
        }`}
      >
        {/* En-tête avec bouton Hamburger (Plier / Déplier) */}
        <div className="h-16 flex items-center px-3 border-b border-slate-100 shrink-0 gap-3">
          <button
            type="button"
            onClick={onToggleExpand}
            aria-label={expanded ? 'Réduire le menu' : 'Déplier le menu'}
            title={expanded ? 'Réduire le menu' : 'Déplier le menu'}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-700 hover:bg-slate-100 active:bg-slate-200 transition-colors cursor-pointer shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>

          {expanded && (
            <div className="overflow-hidden whitespace-nowrap">
              <div className="flex items-center gap-1">
                <span className="px-1.5 py-0.5 rounded bg-emerald-800 text-white font-bold text-xs tracking-wider">
                  FS
                </span>
                <span className="font-bold text-slate-900 text-sm tracking-tight">
                  CampusConnect
                </span>
              </div>
              <p className="text-[11px] text-slate-500 truncate">{roleTitle}</p>
            </div>
          )}
        </div>

        {/* Liste des sections avec séparateurs et badges */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-2 space-y-1">
          {items.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeId;

            return (
              <React.Fragment key={item.id}>
                {item.dividerBefore && (
                  <div className="my-2.5 border-t border-slate-200/80 mx-1" />
                )}

                <button
                  type="button"
                  onClick={() => {
                    onSelect(item.id);
                    // Sur mobile, replier automatiquement après sélection
                    if (window.innerWidth < 1024 && expanded) {
                      onToggleExpand();
                    }
                  }}
                  title={!expanded ? item.label : undefined}
                  className={`w-full flex items-center gap-3.5 px-2.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer relative group ${
                    isActive
                      ? 'bg-slate-100 text-slate-950 font-semibold'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <div className="relative flex items-center justify-center w-6 h-6 shrink-0">
                    <Icon
                      className={`w-5 h-5 ${
                        isActive ? 'text-emerald-800 stroke-[2.2]' : 'text-slate-500 group-hover:text-slate-800'
                      }`}
                    />
                    {item.hasNotificationDot && (
                      <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white" />
                    )}
                  </div>

                  {expanded && (
                    <div className="flex items-center justify-between flex-1 min-w-0">
                      <span className="truncate">{item.label}</span>
                      {item.badge && (
                        <span className="ml-2 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide rounded bg-slate-900 text-white shrink-0">
                          {item.badge}
                        </span>
                      )}
                    </div>
                  )}
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        {/* Pied de barre latérale : Déconnexion */}
        <div className="p-2 border-t border-slate-100 shrink-0">
          <button
            type="button"
            onClick={onLogout}
            title={!expanded ? 'Déconnexion' : undefined}
            className="w-full flex items-center gap-3.5 px-2.5 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-center w-6 h-6 shrink-0">
              <LogOut className="w-5 h-5" />
            </div>
            {expanded && <span className="truncate">Déconnexion</span>}
          </button>
        </div>
      </aside>
    </>
  );
};
