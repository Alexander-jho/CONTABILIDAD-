import { BrowserRouter as Router, Routes, Route, Link, useLocation } from "react-router-dom";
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
  ChevronRight
} from "lucide-react";
import { useState } from "react";
import { cn } from "./lib/utils";
import { motion, AnimatePresence } from "motion/react";

// Pages
import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
import Purchases from "./pages/Purchases";
import Sales from "./pages/Sales";
import Production from "./pages/Production";
import CashFlow from "./pages/CashFlow";
import Employees from "./pages/Employees";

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

const Sidebar = ({ collapsed, setCollapsed }: { collapsed: boolean, setCollapsed: (v: boolean) => void }) => {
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
        <NavItem to="/" icon={LayoutDashboard} label="Dashboard" collapsed={collapsed} />
        <NavItem to="/inventario" icon={Package} label="Inventario" collapsed={collapsed} />
        <NavItem to="/compras" icon={ShoppingCart} label="Compras" collapsed={collapsed} />
        <NavItem to="/ventas" icon={TrendingUp} label="Ventas" collapsed={collapsed} />
        <NavItem to="/produccion" icon={Scissors} label="Producción / Desposte" collapsed={collapsed} />
        <NavItem to="/caja" icon={Wallet} label="Caja" collapsed={collapsed} />
        <NavItem to="/empleados" icon={Users} label="Empleados" collapsed={collapsed} />
      </nav>

      <div className="p-4 border-t border-slate-100">
        <div className={cn("flex items-center gap-3", collapsed ? "justify-center" : "")}>
          <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-bold text-xs">
            A
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <p className="text-sm font-semibold text-slate-900 truncate">Admin Business</p>
              <p className="text-xs text-slate-500 truncate">Socio Gerente</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <Router>
      <div className="flex bg-slate-50 min-h-screen text-slate-900 font-sans">
        <Sidebar collapsed={sidebarCollapsed} setCollapsed={setSidebarCollapsed} />
        
        <main className="flex-1 overflow-y-auto p-8 max-w-[1600px] mx-auto w-full">
          <AnimatePresence mode="wait">
            <motion.div
              key={window.location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/inventario" element={<Products />} />
                <Route path="/compras" element={<Purchases />} />
                <Route path="/ventas" element={<Sales />} />
                <Route path="/produccion" element={<Production />} />
                <Route path="/caja" element={<CashFlow />} />
                <Route path="/empleados" element={<Employees />} />
              </Routes>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </Router>
  );
}
