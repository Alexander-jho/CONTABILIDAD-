import { useEffect, useState } from "react";
import { 
  TrendingUp, 
  TrendingDown, 
  Package, 
  Wallet, 
  ArrowUpRight, 
  ArrowDownRight,
  ShoppingCart,
  Users
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area,
  Cell,
  PieChart,
  Pie
} from "recharts";
import { ProductService, SaleService, PurchaseService, FinanceService } from "../services/erpService";
import { formatCurrency, formatNumber } from "../lib/utils";
import { Product, Sale, Purchase, Transaction } from "../types";
import { startOfWeek, endOfWeek, eachDayOfInterval, format, isSameDay, subDays } from "date-fns";
import { es } from "date-fns/locale";

const StatCard = ({ title, value, icon: Icon, trend, color }: any) => (
  <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
    <div className="flex justify-between items-start">
      <div>
        <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
        <h3 className="text-2xl font-bold text-slate-900">{value}</h3>
        {trend && (
          <div className={cn("flex items-center gap-1 mt-2 text-xs font-semibold", 
            trend.type === 'up' ? "text-emerald-600" : "text-rose-600")}>
            {trend.type === 'up' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {trend.value}
          </div>
        )}
      </div>
      <div className={cn("p-3 rounded-xl", color)}>
        <Icon className="text-white" size={24} />
      </div>
    </div>
  </div>
);

// Helper for cn (redefining locally just in case utils.ts isn't fully ready in mind)
function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(" ");
}

export default function Dashboard() {
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  useEffect(() => {
    const unsubProducts = ProductService.subscribe(setProducts);
    const unsubSales = SaleService.subscribe(setSales);
    const unsubPurchases = PurchaseService.subscribe(setPurchases);
    const unsubFinance = FinanceService.subscribeTransactions(setTransactions);
    return () => {
      unsubProducts();
      unsubSales();
      unsubPurchases();
      unsubFinance();
    };
  }, []);

  // Aggregations
  const totalSales = sales.reduce((acc, s) => acc + s.total, 0);
  const totalPurchases = purchases.reduce((acc, p) => acc + p.total, 0);
  const totalProfit = sales.reduce((acc, s) => acc + s.profit, 0);
  const currentCash = transactions.reduce((acc, tx) => acc + (tx.type === 'entry' ? tx.amount : -tx.amount), 0);

  // Weekly Sales Graph Data
  const last7Days = Array.from({ length: 7 }, (_, i) => subDays(new Date(), 6 - i));
  const weeklyData = last7Days.map(day => {
    const daySales = sales.filter(s => {
      const sDate = s.date?.toDate ? s.date.toDate() : new Date(s.date);
      return isSameDay(sDate, day);
    }).reduce((acc, s) => acc + s.total, 0);

    return {
      name: format(day, "eee", { locale: es }),
      total: daySales
    };
  });

  // Sales by Category
  const categorySales = products.map(p => {
    const productSales = sales.reduce((acc, s) => {
      const item = s.items.find(i => i.productId === p.id);
      return acc + (item ? item.price * item.quantity : 0);
    }, 0);
    return { name: p.name, value: productSales, category: p.category };
  });

  const categoryAgg = Object.values(categorySales.reduce((acc: any, curr) => {
    if (!acc[curr.category]) acc[curr.category] = { name: curr.category, value: 0 };
    acc[curr.category].value += curr.value;
    return acc;
  }, {}));

  const COLORS = ['#f97316', '#fbbf24', '#f59e0b', '#ea580c', '#c2410c'];

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500">Resumen general del negocio de alimentos</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Ventas Totales" 
          value={formatCurrency(totalSales)} 
          icon={TrendingUp} 
          color="bg-orange-500"
        />
        <StatCard 
          title="Utilidad Neta" 
          value={formatCurrency(totalProfit)} 
          icon={TrendingUp} 
          trend={{ value: "2.4% vs mes ant.", type: "up" }}
          color="bg-emerald-500"
        />
        <StatCard 
          title="Caja Actual" 
          value={formatCurrency(currentCash)} 
          icon={Wallet} 
          color="bg-blue-500"
        />
        <StatCard 
          title="Valor Inventario" 
          value={formatCurrency(products.reduce((acc, p) => acc + (p.currentStock * p.cost), 0))} 
          icon={Package} 
          color="bg-amber-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <h3 className="text-lg font-bold mb-6">Ventas últimos 7 días</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyData}>
                <defs>
                  <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis hide />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  formatter={(val: number) => [formatCurrency(val), "Ventas"]}
                />
                <Area type="monotone" dataKey="total" stroke="#f97316" strokeWidth={3} fillOpacity={1} fill="url(#colorTotal)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <h3 className="text-lg font-bold mb-6">Ventas por Categoría</h3>
          <div className="h-80 flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryAgg}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {categoryAgg.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val: number) => formatCurrency(val)} />
              </PieChart>
            </ResponsiveContainer>
            <div className="w-1/3 space-y-2">
              {(categoryAgg as any[]).map((item, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }}></div>
                  <span className="text-xs text-slate-600 font-medium truncate">{item.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm md:col-span-2">
          <h3 className="text-lg font-bold mb-4">Top Productos Vendidos</h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-slate-400 text-left border-bottom">
                <th className="pb-3 font-medium italic serif">Producto</th>
                <th className="pb-3 font-medium italic serif">Categoría</th>
                <th className="pb-3 font-medium italic serif">Ventas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {products.map(p => {
                const total = sales.reduce((acc, s) => acc + (s.items.find(i => i.productId === p.id)?.quantity || 0), 0);
                return { ...p, totalSalesQty: total };
              })
              .sort((a, b) => b.totalSalesQty - a.totalSalesQty)
              .slice(0, 5)
              .map((p, i) => (
                <tr key={i} className="hover:bg-slate-50 transition-colors">
                  <td className="py-4 font-semibold">{p.name}</td>
                  <td className="py-4 text-slate-500">{p.category}</td>
                  <td className="py-4 font-mono text-orange-600 font-bold">{formatNumber(p.totalSalesQty)} {p.unitType}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <h3 className="text-lg font-bold mb-4">Últimos Movimientos</h3>
          <div className="space-y-4">
            {transactions.slice(0, 6).map((tx, i) => (
              <div key={i} className="flex items-center justify-between group">
                <div className="flex items-center gap-3">
                  <div className={cn("w-8 h-8 rounded-full flex items-center justify-center", 
                    tx.type === 'entry' ? "bg-emerald-100 text-emerald-600" : "bg-rose-100 text-rose-600")}>
                    {tx.type === 'entry' ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                  </div>
                  <div>
                    <p className="text-sm font-semibold truncate max-w-[120px]">{tx.description}</p>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider">{format(tx.date?.toDate ? tx.date.toDate() : new Date(tx.date), "dd MMM")}</p>
                  </div>
                </div>
                <span className={cn("text-xs font-bold font-mono", tx.type === 'entry' ? "text-emerald-600" : "text-rose-600")}>
                  {tx.type === 'entry' ? '+' : '-'}{formatCurrency(tx.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
