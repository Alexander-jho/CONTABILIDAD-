import { useEffect, useState, FormEvent } from "react";
import { Plus, Wallet, TrendingUp, TrendingDown, Calendar, Search, Filter } from "lucide-react";
import { FinanceService } from "../services/erpService";
import { Transaction, TransactionType } from "../types";
import { TRANSACTION_CATEGORIES } from "../constants";
import { Modal } from "../components/Modal";
import { formatCurrency, cn } from "../lib/utils";
import { format } from "date-fns";

export default function CashFlow() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  
  // Form State
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    type: 'exit' as TransactionType,
    amount: 0,
    description: "",
    category: TRANSACTION_CATEGORIES[3], // Gasto General
  });

  useEffect(() => {
    return FinanceService.subscribeTransactions(setTransactions);
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await FinanceService.createManualEntry({
        ...formData,
        date: new Date(formData.date)
      });
      setIsModalOpen(false);
      setFormData({
        date: new Date().toISOString().split('T')[0],
        type: 'exit',
        amount: 0,
        description: "",
        category: TRANSACTION_CATEGORIES[3],
      });
    } catch (error) {
      console.error(error);
      alert("Error registrando transacción");
    }
  };

  const balance = transactions.reduce((acc, tx) => acc + (tx.type === 'entry' ? tx.amount : -tx.amount), 0);
  const filtered = transactions.filter(t => t.description.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Caja y Flujo</h1>
          <p className="text-slate-500">Gestión de ingresos y egresos de efectivo</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all active:scale-95"
        >
          <Plus size={20} />
          Registrar Movimiento
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm col-span-1">
          <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Saldo en Caja</p>
          <h2 className={cn("text-3xl font-black", balance >= 0 ? "text-emerald-600" : "text-rose-600")}>
            {formatCurrency(balance)}
          </h2>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm col-span-1">
          <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Ingresos</p>
          <h2 className="text-3xl font-black text-emerald-600 flex items-center gap-2">
            <TrendingUp size={24} /> {formatCurrency(transactions.filter(t => t.type === 'entry').reduce((acc, t) => acc + t.amount, 0))}
          </h2>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm col-span-1">
          <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Egresos</p>
          <h2 className="text-3xl font-black text-rose-600 flex items-center gap-2">
            <TrendingDown size={24} /> {formatCurrency(transactions.filter(t => t.type === 'exit').reduce((acc, t) => acc + t.amount, 0))}
          </h2>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Buscar por descripción..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border-none rounded-xl text-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="bg-slate-50 text-slate-400 text-xs uppercase tracking-wider">
              <th className="px-6 py-4 font-medium">Fecha</th>
              <th className="px-6 py-4 font-medium">Categoría</th>
              <th className="px-6 py-4 font-medium">Descripción</th>
              <th className="px-6 py-4 text-right">Monto</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((tx) => (
              <tr key={tx.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-6 py-4 text-slate-500">
                  {format(tx.date?.toDate ? tx.date.toDate() : new Date(tx.date), "dd/MM HH:mm")}
                </td>
                <td className="px-6 py-4">
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] font-bold uppercase">
                    {tx.category}
                  </span>
                </td>
                <td className="px-6 py-4 font-medium italic">{tx.description}</td>
                <td className={cn("px-6 py-4 text-right font-bold font-mono",
                  tx.type === 'entry' ? "text-emerald-600" : "text-rose-600")}>
                  {tx.type === 'entry' ? '+' : '-'}{formatCurrency(tx.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Nuevo Movimiento">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Fecha</label>
              <input 
                type="date"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200"
                value={formData.date}
                onChange={(e) => setFormData({...formData, date: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Tipo</label>
              <select 
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white"
                value={formData.type}
                onChange={(e) => setFormData({...formData, type: e.target.value as TransactionType})}
              >
                <option value="entry">Ingreso (+)</option>
                <option value="exit">Egreso (-)</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Monto</label>
            <input 
              type="number"
              required
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xl font-bold"
              value={formData.amount || ""}
              onChange={(e) => setFormData({...formData, amount: Number(e.target.value)})}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Categoría</label>
            <select 
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white"
              value={formData.category}
              onChange={(e) => setFormData({...formData, category: e.target.value})}
            >
              {TRANSACTION_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Descripción</label>
            <textarea 
              required
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200"
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              placeholder="Ej: Pago de arriendo, Retiro por caja..."
              rows={3}
            />
          </div>
          <button 
            type="submit"
            className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold shadow-xl hover:bg-blue-700 transition-all"
          >
            Guardar Movimiento
          </button>
        </form>
      </Modal>
    </div>
  );
}
