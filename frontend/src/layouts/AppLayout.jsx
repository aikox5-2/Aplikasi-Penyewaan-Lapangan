import React, { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  LayoutDashboard,
  CalendarDays,
  History,
  Grid,
  Tag,
  Users,
  BarChart3,
  ClipboardList,
  LogOut,
  Menu,
  X,
  PlusCircle,
  Home,
  User,
  Ticket,
} from "lucide-react";

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const role = user?.role;

  const penyewaNav = [
    { label: "Dashboard", path: "/penyewa/dashboard", icon: LayoutDashboard },
    { label: "Cari & Booking", path: "/penyewa/booking", icon: CalendarDays },
    { label: "Riwayat Booking", path: "/penyewa/riwayat", icon: History },
    { label: "Profile", path: "/profile", icon: User },
  ];

  const petugasNav = [
    { label: "Dashboard", path: "/petugas/dashboard", icon: LayoutDashboard },
    { label: "Kelola Booking", path: "/petugas/booking", icon: ClipboardList },
    {
      label: "Input Booking Baru",
      path: "/petugas/booking-baru",
      icon: PlusCircle,
    },
    { label: "Profile", path: "/profile", icon: User },
  ];

  const adminNav = [
    {
      label: "Dashboard Admin",
      path: "/admin/dashboard",
      icon: LayoutDashboard,
    },
    { label: "Data Lapangan", path: "/admin/lapangan", icon: Grid },
    { label: "Jenis Lapangan", path: "/admin/jenis-lapangan", icon: Tag },
    { label: "Manajemen Tarif", path: "/admin/tarif", icon: Tag },
    { label: "Manajemen Voucher", path: "/admin/voucher", icon: Ticket },
    { label: "Rekap Pendapatan", path: "/admin/pendapatan", icon: BarChart3 },
    { label: "Manajemen User", path: "/admin/users", icon: Users },
    { label: "Audit Log", path: "/admin/audit-log", icon: History },
    { label: "Profile", path: "/profile", icon: User },
  ];

  const currentNav =
    role === "admin" ? adminNav : role === "petugas" ? petugasNav : penyewaNav;

  const roleName =
    {
      admin: "Administrator",
      petugas: "Petugas Arena",
      penyewa: "Penyewa",
    }[role] || "Pengguna";

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#181816] flex flex-col md:flex-row font-sans">
      {/* Mobile Header */}
      <header className="md:hidden bg-[#111110] text-white border-b border-white/10 px-5 py-4 flex items-center justify-between sticky top-0 z-40">
        <span className="font-serif text-lg tracking-[0.22em] uppercase text-white">
          Bemberno
        </span>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-1.5 text-stone-300 hover:text-white focus:outline-none cursor-pointer"
        >
          {sidebarOpen ? (
            <X className="w-5 h-5" />
          ) : (
            <Menu className="w-5 h-5" />
          )}
        </button>
      </header>

      {/* Sidebar Overlay for Mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`group fixed md:sticky top-0 left-0 z-50 h-screen w-64 md:w-[72px] md:hover:w-64 bg-[#111110] text-white border-r border-white/10 flex flex-col transition-all duration-300 ease-in-out overflow-hidden md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Text Only */}
        <div className="px-5 py-6 border-b border-white/10 flex items-center justify-between min-h-[77px]">
          <div className="flex items-center">
            <span className="hidden md:block md:group-hover:hidden font-serif text-xl text-white w-8 text-center">
              B
            </span>
            <span className="font-serif text-xl tracking-[0.22em] uppercase text-white block md:hidden md:group-hover:block whitespace-nowrap">
              Bemberno
            </span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="md:hidden text-stone-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-5 space-y-1">
          <div className="text-[10px] uppercase text-stone-500 px-3 pb-2 tracking-[0.2em] whitespace-nowrap md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-200">
            Menu Utama
          </div>
          {currentNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                title={item.label}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 text-xs tracking-wide transition-colors whitespace-nowrap ${
                    isActive
                      ? "bg-white text-[#111110] font-medium"
                      : "text-stone-400 hover:bg-white/5 hover:text-white"
                  }`
                }
              >
                <Icon className="w-4 h-4 flex-shrink-0 mx-auto md:mx-0" />
                <span className="md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-200">
                  {item.label}
                </span>
              </NavLink>
            );
          })}

          <div className="pt-6 pb-1">
            <div className="text-[10px] uppercase text-stone-500 px-3 pb-2 tracking-[0.2em] whitespace-nowrap md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-200">
              Tautan
            </div>
            <NavLink
              to="/"
              title="Halaman Utama"
              className="flex items-center gap-3 px-3 py-2.5 text-xs tracking-wide text-stone-400 hover:text-white hover:bg-white/5 transition-colors whitespace-nowrap"
            >
              <Home className="w-4 h-4 flex-shrink-0 mx-auto md:mx-0" />
              <span className="md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-200">
                Halaman Utama
              </span>
            </NavLink>
          </div>
        </div>

        {/* Footer Logout */}
        <div className="p-3 border-t border-white/10">
          <button
            onClick={handleLogout}
            title="Keluar Akun"
            className="w-full flex items-center gap-3 px-3 py-2.5 text-xs tracking-wide text-stone-400 hover:bg-white/5 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 flex-shrink-0 mx-auto md:mx-0" />
            <span className="md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-200">
              Keluar Akun
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content Pane */}
      <main className="flex-1 min-w-0 flex flex-col bg-[#F6F5F1] min-h-screen">
        <div className="p-5 sm:p-8 lg:p-10 max-w-[1280px] w-full mx-auto flex-1">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
