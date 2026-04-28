import { BrowserRouter as Router, Routes, Route, Link, useLocation, Navigate } from "react-router-dom";
import { 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  TrendingUp, 
  Scissors, 
  Users, 
  Wallet,
  Menu,
  X,
  ChevronRight,
  LogOut,
  UserCheck
} from "lucide-react";
import { useState, useEffect } from "react";
import { cn } from "./lib/utils";
import { motion, AnimatePresence } from "motion/react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "./lib/firebase";
import { UserService } from "./services/erpService";
import { UserProfile } from "./types";

// Pages
import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
import Purchases from "./pages/Purchases";
import Sales from "./pages/Sales";
import Production from "./pages/Production";
import CashFlow from "./pages/CashFlow";
import Employees from "./pages/Employees";
import Login from "./pages/Login";
import AdminUsers from "./pages/AdminUsers";

const NavItem = ({ to, icon: Icon, label, collapsed }: { to: string, icon: any, label: string, collapsed: boolean }) => {
  const location = useLocation();
  const isActive = location.pathname === to;

  return (
    <Link
      to={to}
      className={cn(
        "flex items-center gap-3 px-3 py-3 rounded-lg transition-all duration-200 group relative",
        isActive 
          ? "bg-orange-500 text-white shadow-lg shadow-orange-200" 
          : "text-slate-600 hover:bg-slate-100 hover:text-orange-600"
      )}
    >
      <Icon size={20} className={cn("shrink-0", isActive ? "text-white" : "group-hover:text-orange-600")} />
      {!collapsed && <span className="font-medium text-sm">{label}</span>}
      {collapsed && (
        <div className="absolute left-14 bg-slate-800 text-white px-2 py-1 rounded text-xs opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
          {label}
        </div>
      )}
    </Link>
  );
};

const Sidebar = ({ collapsed, setCollapsed, userProfile }: { collapsed: boolean, setCollapsed: (v: boolean) => void, userProfile: UserProfile }) => {
  const isAdmin = userProfile.role === 'admin';

  return (
    <div className={cn(
      "h-screen bg-white border-r border-slate-200 flex flex-col transition-all duration-300 relative",
      collapsed ? "w-20" : "w-64"
    )}>
      <div className="p-6 flex items-center justify-between">
        {!collapsed && (
          <span className="text-xl font-bold bg-gradient-to-r from-orange-600 to-amber-500 bg-clip-text text-transparent">
            FoodFlow ERP
          </span>
        )}
        <button 
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 hover:bg-slate-100 rounded-md text-slate-500"
        >
          {collapsed ? <Menu size={20} /> : <X size={20} />}
        </button>
      </div>

      <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
        {isAdmin && <NavItem to="/" icon={LayoutDashboard} label="Dashboard" collapsed={collapsed} />}
        {isAdmin && <NavItem to="/inventario" icon={Package} label="Inventario" collapsed={collapsed} />}
        {isAdmin && <NavItem to="/compras" icon={ShoppingCart} label="Compras" collapsed={collapsed} />}
        <NavItem to="/ventas" icon={TrendingUp} label="Ventas" collapsed={collapsed} />
        {isAdmin && <NavItem to="/produccion" icon={Scissors} label="Producción / Desposte" collapsed={collapsed} />}
        {isAdmin && <NavItem to="/caja" icon={Wallet} label="Caja" collapsed={collapsed} />}
        {isAdmin && <NavItem to="/empleados" icon={Users} label="Empleados" collapsed={collapsed} />}
        {isAdmin && <NavItem to="/accesos" icon={UserCheck} label="Personal" collapsed={collapsed} />}
      </nav>

      <div className="p-4 border-t border-slate-100">
        <div className={cn("flex flex-col gap-3", collapsed ? "items-center" : "")}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-bold text-xs">
              {userProfile.name.charAt(0)}
            </div>
            {!collapsed && (
              <div className="overflow-hidden">
                <p className="text-sm font-semibold text-slate-900 truncate">{userProfile.name}</p>
                <p className="text-[10px] text-slate-500 truncate uppercase font-bold tracking-widest">{userProfile.role}</p>
              </div>
            )}
          </div>
          <button 
            onClick={() => signOut(auth)}
            className={cn(
              "flex items-center gap-2 p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors text-xs font-bold",
              collapsed ? "justify-center" : ""
            )}
          >
            <LogOut size={16} />
            {!collapsed && "Cerrar Sesión"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const p = await UserService.getProfile(u.uid);
        setProfile(p);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user || !profile) {
    return <Router><Routes><Route path="*" element={<Login />} /></Routes></Router>;
  }

  const isAdmin = profile.role === 'admin';

  return (
    <Router>
      <div className="flex bg-slate-50 min-h-screen text-slate-900 font-sans">
        <Sidebar collapsed={sidebarCollapsed} setCollapsed={setSidebarCollapsed} userProfile={profile} />
        
        <main className="flex-1 overflow-y-auto p-8 max-w-[1600px] mx-auto w-full">
          <AnimatePresence mode="wait">
            <Routes>
              {isAdmin && <Route path="/" element={<Dashboard />} />}
              {isAdmin && <Route path="/inventario" element={<Products />} />}
              {isAdmin && <Route path="/compras" element={<Purchases />} />}
              <Route path="/ventas" element={<Sales />} />
              {isAdmin && <Route path="/produccion" element={<Production />} />}
              {isAdmin && <Route path="/caja" element={<CashFlow />} />}
              {isAdmin && <Route path="/empleados" element={<Employees />} />}
              {isAdmin && <Route path="/accesos" element={<AdminUsers />} />}
              <Route path="*" element={<Navigate to={isAdmin ? "/" : "/ventas"} replace />} />
            </Routes>
          </AnimatePresence>
        </main>
      </div>
    </Router>
  );
}
