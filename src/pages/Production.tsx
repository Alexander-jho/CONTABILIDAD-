import { useEffect, useState, FormEvent } from "react";
import { Plus, Scissors, Calendar, Package, Trash2, ArrowRight } from "lucide-react";
import { ProductionService, ProductService } from "../services/erpService";
import { Product, Production } from "../types";
import { Modal } from "../components/Modal";
import { formatCurrency, formatNumber, cn } from "../lib/utils";
import { format } from "date-fns";

export default function ProductionPage() {
  const [productions, setProductions] = useState<Production[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Form State
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [baseProductId, setBaseProductId] = useState("");
  const [baseQuantity, setBaseQuantity] = useState(0);
  const [generatedProducts, setGeneratedProducts] = useState<{ productId: string, productName: string, quantity: number }[]>([]);
  
  // Selection State
  const [selGenProdId, setSelGenProdId] = useState("");
  const [selGenQty, setSelGenQty] = useState(0);

  useEffect(() => {
    const unsubP = ProductionService.subscribe(setProductions);
    const unsubProd = ProductService.subscribe(setProducts);
    return () => { unsubP(); unsubProd(); };
  }, []);

  const baseProduct = products.find(p => p.id === baseProductId);

  const addGenerated = () => {
    const p = products.find(x => x.id === selGenProdId);
    if (!p || selGenQty <= 0) return;
    setGeneratedProducts([...generatedProducts, { productId: p.id, productName: p.name, quantity: selGenQty }]);
    setSelGenProdId("");
    setSelGenQty(0);
  };

  const removeGenerated = (idx: number) => {
    setGeneratedProducts(generatedProducts.filter((_, i) => i !== idx));
  };

  const calculateProduction = () => {
    if (!baseProduct || baseQuantity <= 0 || generatedProducts.length === 0) return null;
    
    const totalCost = baseProduct.cost * baseQuantity;
    const totalGenQty = generatedProducts.reduce((acc, curr) => acc + curr.quantity, 0);
    
    // Distribute cost proportionally by quantity
    const itemsWithCost = generatedProducts.map(item => ({
      ...item,
      costAssigned: (item.quantity / totalGenQty) * totalCost
    }));

    return { totalCost, itemsWithCost };
  };

  const prodResult = calculateProduction();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const res = calculateProduction();
    if (!res || !baseProduct) return;
    
    try {
      await ProductionService.create({
        date: new Date(date),
        baseProductId,
        baseProductName: baseProduct.name,
        baseQuantity,
        generatedProducts: res.itemsWithCost,
        totalCost: res.totalCost
      });
      setIsModalOpen(false);
      setGeneratedProducts([]);
      setBaseProductId("");
      setBaseQuantity(0);
    } catch (error) {
      console.error(error);
      alert("Error registrando producción");
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Producción / Desposte</h1>
          <p className="text-slate-500">Transformación de productos base</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-amber-600 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-amber-700 shadow-lg shadow-amber-200 transition-all active:scale-95"
        >
          <Plus size={20} />
          Registrar Desposte
        </button>
      </header>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-slate-50 text-slate-400 text-xs uppercase tracking-wider">
              <th className="px-6 py-4 font-medium">Fecha</th>
              <th className="px-6 py-4 font-medium">Producto Base</th>
              <th className="px-6 py-4 font-medium">Cant. Usada</th>
              <th className="px-6 py-4 font-medium">Productos Resultantes</th>
              <th className="px-6 py-4 text-right">Costo Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {productions.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-6 py-4 text-sm text-slate-600">
                  {format(p.date?.toDate ? p.date.toDate() : new Date(p.date), "dd/MM/yyyy")}
                </td>
                <td className="px-6 py-4 font-semibold">{p.baseProductName}</td>
                <td className="px-6 py-4 text-sm font-mono">{formatNumber(p.baseQuantity)}</td>
                <td className="px-6 py-4">
                  <div className="flex flex-wrap gap-1">
                    {p.generatedProducts.map((g, i) => (
                      <span key={i} className="px-2 py-0.5 bg-amber-50 text-amber-700 rounded text-[9px] font-bold">
                        {g.productName} ({formatNumber(g.quantity)})
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-6 py-4 text-right font-bold text-slate-900">
                  {formatCurrency(p.totalCost)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {productions.length === 0 && (
          <div className="py-20 text-center text-slate-400">
            <Scissors size={48} className="mx-auto mb-3 opacity-20" />
            <p>No hay registros de producción</p>
          </div>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Nuevo Proceso de Desposte">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-slate-50 p-4 rounded-2xl space-y-4 border border-slate-100">
            <p className="text-sm font-bold text-slate-800">1. Materia Prima</p>
            <div className="grid grid-cols-1 gap-4">
              <input 
                type="date"
                required
                className="px-4 py-2.5 rounded-xl border border-slate-200 w-full"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-4">
                <select 
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white"
                  value={baseProductId}
                  onChange={(e) => setBaseProductId(e.target.value)}
                  required
                >
                  <option value="">Producto Base...</option>
                  {products.filter(p => p.type === 'production').map(p => (
                    <option key={p.id} value={p.id}>{p.name} (Stock: {p.currentStock})</option>
                  ))}
                </select>
                <input 
                  type="number"
                  placeholder="Cantidad a usar"
                  className="px-4 py-2.5 rounded-xl border border-slate-200"
                  value={baseQuantity || ""}
                  onChange={(e) => setBaseQuantity(Number(e.target.value))}
                  required
                />
              </div>
            </div>
          </div>

          <div className="space-y-3">
             <p className="text-sm font-bold text-slate-800">2. Productos Generados</p>
             <div className="flex gap-2">
                <select 
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  value={selGenProdId}
                  onChange={(e) => setSelGenProdId(e.target.value)}
                >
                  <option value="">Seleccionar Resultado...</option>
                  {products.filter(p => p.id !== baseProductId).map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                <input 
                  type="number"
                  placeholder="Cant"
                  className="w-24 px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
                  value={selGenQty || ""}
                  onChange={(e) => setSelGenQty(Number(e.target.value))}
                />
                <button 
                  type="button" 
                  onClick={addGenerated}
                  className="px-4 bg-slate-900 text-white rounded-xl font-bold"
                >
                  +
                </button>
             </div>
             
             <div className="space-y-2">
                {generatedProducts.map((item, i) => (
                  <div key={i} className="flex justify-between items-center p-3 bg-white border border-slate-100 rounded-xl">
                    <p className="text-sm font-bold">{item.productName}</p>
                    <div className="flex items-center gap-4">
                      <p className="text-sm font-mono text-slate-600">{formatNumber(item.quantity)}</p>
                      <button type="button" onClick={() => removeGenerated(i)} className="text-rose-500">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
             </div>
          </div>

          {prodResult && (
            <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 space-y-2">
              <p className="text-xs font-black text-amber-700 uppercase tracking-widest">Resumen Costos</p>
              <div className="flex justify-between font-bold text-sm">
                <span>Costo Total Materia Prima</span>
                <span>{formatCurrency(prodResult.totalCost)}</span>
              </div>
              <div className="text-[10px] space-y-1 pt-2 border-t border-amber-200">
                {prodResult.itemsWithCost.map((item, i) => (
                  <div key={i} className="flex justify-between text-amber-900/60">
                    <span>{item.productName} ({(item.costAssigned / prodResult.totalCost * 100).toFixed(0)}%)</span>
                    <span>{formatCurrency(item.costAssigned)} /und</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <button 
            type="submit"
            disabled={!prodResult}
            className="w-full py-4 bg-amber-600 text-white rounded-xl font-bold shadow-xl hover:bg-amber-700 transition-all disabled:opacity-50"
          >
            Finalizar Producción
          </button>
        </form>
      </Modal>
    </div>
  );
}
