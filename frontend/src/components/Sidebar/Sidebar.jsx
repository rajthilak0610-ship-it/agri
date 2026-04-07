import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { AudioLines, Bot, House, ScanSearch, Sprout, CalendarDays, LogOut } from "lucide-react";
import { useUser } from "../../context/UserContext.jsx";

const Sidebar = () => {
  const navigate = useNavigate();
  const { logout } = useUser();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navItems = [
    { to: "/", icon: House, label: "Home", description: "Overview" },
    { to: "/crop-recommendation", icon: Sprout, label: "Crop", description: "What to grow" },
    { to: "/timeline", icon: CalendarDays, label: "Timeline", description: "Daily tasks" },
    { to: "/disease", icon: ScanSearch, label: "Health", description: "Disease scan" },
    { to: "/assistant", icon: Bot, label: "Assistant", description: "Ask AI" },
  ];

  return (
    <aside className="hidden h-screen w-32 shrink-0 flex-col border-r border-white/60 bg-[linear-gradient(180deg,_rgba(23,79,70,0.96),_rgba(15,47,43,0.98))] text-white lg:flex">
      <div className="border-b border-white/10 px-4 py-5 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[22px] bg-white/10 text-[#d8f3dc]">
          <AudioLines className="h-7 w-7" />
        </div>
        <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-white/72">Agri AI</p>
      </div>

      <nav className="flex-1 space-y-2 overflow-y-auto px-3 py-6">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `group flex flex-col items-center gap-2 rounded-[24px] px-3 py-4 text-center transition ${
                isActive
                  ? "bg-white text-[#174f46] shadow-[0_20px_50px_rgba(0,0,0,0.18)]"
                  : "text-white/78 hover:bg-white/8 hover:text-white"
              }`
            }
          >
            {({ isActive }) => {
              const Icon = item.icon;
              return (
                <>
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-[18px] transition ${
                      isActive ? "bg-[#eaf7ef] text-[#1f7a63]" : "bg-white/8 text-white/88 group-hover:bg-white/12"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-semibold leading-tight">{item.label}</span>
                  <span className={`text-[10px] ${isActive ? "text-[#5c746d]" : "text-white/56"}`}>{item.description}</span>
                </>
              );
            }}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-white/10 bg-black/10 px-4 py-6 text-center space-y-4">
        <button 
          onClick={handleLogout}
          className="group flex flex-col items-center gap-1.5 w-full py-2 text-white/60 hover:text-red-300 transition-colors"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-[16px] bg-white/5 group-hover:bg-red-500/20 transition-all">
            <LogOut className="h-4 w-4" />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider">Logout</span>
        </button>

        <div className="inline-flex items-center gap-2 rounded-full bg-white/8 px-3 py-2">
          <div className="h-2 w-2 rounded-full bg-[#a8d5ba]" />
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/74">AI Ready</p>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
