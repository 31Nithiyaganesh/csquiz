import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Database,
  PlusCircle,
  PlusSquare,
  Radio,
  BarChart3,
  History,
  LogOut,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Question Bank', to: '/admin/questions', icon: Database, end: true },
  { label: 'Create Question', to: '/admin/questions/create', icon: PlusCircle },
  { label: 'Create Room', to: '/admin/rooms/create', icon: PlusSquare },
  { label: 'Active Competitions', to: '/admin/rooms', icon: Radio, end: true },
  { label: 'Student Results', to: '/admin/results', icon: BarChart3 },
  { label: 'Competition History', to: '/admin/history', icon: History },
];

export default function AdminLayout() {
  const { admin, logoutAdmin } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logoutAdmin();
    navigate('/admin/login');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#101813] border-r border-[#39FF14]/15">
      <div className="p-5 border-b border-[#39FF14]/15">
        <Logo size="sm" />
        <div className="mt-3 flex items-center gap-2 text-xs font-mono text-[#9AFF80] bg-[#39FF14]/10 border border-[#39FF14]/25 rounded-md px-2.5 py-1.5">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">ADMIN PORTAL</span>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[#39FF14]/15 text-[#39FF14] border border-[#39FF14]/40 shadow-neon'
                    : 'text-[#84958A] hover:text-[#E8F5E9] hover:bg-[#121C16] border border-transparent'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#39FF14]/15">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#FF5252] hover:bg-[#FF5252]/10 transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#080D0B] text-[#E8F5E9] flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 fixed inset-y-0 left-0 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] h-full z-10">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3 p-1.5 rounded-md text-[#84958A] hover:text-[#E8F5E9]"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-[#101813]/90 backdrop-blur-md border-b border-[#39FF14]/15 px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#39FF14]/25 text-[#E8F5E9] hover:border-[#39FF14]"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-mono text-[#84958A] hidden sm:inline">
              // Competition Control Center
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/admin/rooms/create')}
              className="arena-btn-primary px-3.5 py-1.5 text-xs sm:text-sm"
            >
              CREATE ROOM
            </button>
            <div className="text-right hidden sm:block">
              <p className="text-xs font-medium text-[#E8F5E9]">
                {admin?.email || 'admin@codearena.dev'}
              </p>
              <p className="text-[11px] font-mono text-[#39FF14]">Authorized Admin</p>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 arena-grid-bg">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
