import { useEffect, useState, FormEvent } from "react";
import { Plus, ShoppingCart, Calendar, User, Package, Trash2, Search } from "lucide-react";
import { PurchaseService, ProductService } from "../services/erpService";
import { Product, Purchase, PurchaseItem, PaymentType } from "../types";
import { Modal } from "../components/Modal";
import { formatCurrency, formatNumber, cn } from "../lib/utils";
import { format } from "date-fns";

export default function Purchases() {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Form State
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [supplier, setSupplier] = useState("");
  const [paymentType, setPaymentType] = useState<PaymentType>("cash");
  const [items, setItems] = useState<PurchaseItem[]>([]);
  
  // Selection State
  const [selectedProductId, setSelectedProductId] = useState("");
  const [selectedQuantity, setSelectedQuantity] = useState(0);
  const [selectedPrice, setSelectedPrice] = useState(0);

  useEffect(() => {
    const unsubP = PurchaseService.subscribe(setPurchases);
    const unsubProd = ProductService.subscribe(setProducts);
    return () => { unsubP(); unsubProd(); };
  }, []);

  const addItem = () => {
    if (!selectedProductId || selectedQuantity <= 0 || selectedPrice <= 0) return;
    const product = products.find(p => p.id === selectedProductId);
    if (!product) return;

    setItems([...items, {
      productId: product.id,
      productName: product.name,
      quantity: selectedQuantity,
      unitPrice: selectedPrice
    }]);
    
    setSelectedProductId("");
    setSelectedQuantity(0);
    setSelectedPrice(0);
  };

  const removeItem = (idx: number) => {
    setItems(items.filter((_, i) => i !== idx));
  };

  const total = items.reduce((acc, item) => acc + (item.quantity * item.unitPrice), 0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    
    try {
      await PurchaseService.create({
        supplier,
        date: new Date(date),
        items,
        paymentType,
        total
      });
      setIsModalOpen(false);
      setItems([]);
      setSupplier("");
    } catch (error) {
      console.error(error);
      alert("Error registering purchase");
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Compras</h1>
          <p className="text-slate-500">Entrada de mercancía y facturación</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-orange-600 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-orange-700 shadow-lg shadow-orange-200 transition-all active:scale-95"
        >
          <Plus size={20} />
          Registrar Compra
        </button>
      </header>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-slate-50 text-slate-400 text-xs uppercase tracking-wider">
              <th className="px-6 py-4 font-medium">Factura #</th>
              <th className="px-6 py-4 font-medium">Fecha</th>
              <th className="px-6 py-4 font-medium">Proveedor</th>
              <th className="px-6 py-4 font-medium text-center">Items</th>
              <th className="px-6 py-4 font-medium">Efectivo/Crédito</th>
              <th className="px-6 py-4 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {purchases.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-6 py-4 font-mono text-orange-600 font-bold">{p.invoiceNumber}</td>
                <td className="px-6 py-4 text-sm text-slate-600">
                  {format(p.date?.toDate ? p.date.toDate() : new Date(p.date), "dd/MM/yyyy")}
                </td>
                <td className="px-6 py-4 text-sm font-semibold">{p.supplier}</td>
                <td className="px-6 py-4 text-center text-sm">{p.items.length}</td>
                <td className="px-6 py-4">
                  <span className={cn("px-2 py-0.5 rounded-md text-[10px] font-black uppercase",
                    p.paymentType === 'cash' ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700")}>
                    {p.paymentType === 'cash' ? 'Contado' : 'Crédito'}
                  </span>
                </td>
                <td className="px-6 py-4 text-right font-bold text-slate-900">
                  {formatCurrency(p.total)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {purchases.length === 0 && (
          <div className="py-20 text-center text-slate-400">
            <ShoppingCart size={48} className="mx-auto mb-3 opacity-20" />
            <p>No se han registrado compras</p>
          </div>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Nueva Compra">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Fecha</label>
              <input 
                type="date"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Metodo Pago</label>
              <select 
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white"
                value={paymentType}
                onChange={(e) => setPaymentType(e.target.value as PaymentType)}
              >
                <option value="cash">Contado</option>
                <option value="credit">Crédito</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Proveedor</label>
            <input 
              required
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200"
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              placeholder="Nombre del proveedor"
            />
          </div>

          <div className="p-4 bg-slate-50 rounded-2xl space-y-4">
            <p className="text-sm font-bold text-slate-700 mb-2">Agregar Productos</p>
            <div className="space-y-3">
              <select 
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
              >
                <option value="">Seleccionar Producto...</option>
                {products.map(p => <option key={p.id} value={p.id}>{p.name} ({p.unitType})</option>)}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input 
                  type="number"
                  placeholder="Cantidad"
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
                  value={selectedQuantity || ""}
                  onChange={(e) => setSelectedQuantity(Number(e.target.value))}
                />
                <input 
                  type="number"
                  placeholder="Precio Unitario"
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
                  value={selectedPrice || ""}
                  onChange={(e) => setSelectedPrice(Number(e.target.value))}
                />
              </div>
              <button 
                type="button"
                onClick={addItem}
                className="w-full py-2 bg-slate-200 text-slate-700 rounded-xl font-bold text-sm hover:bg-slate-300 transition-colors"
                disabled={!selectedProductId || selectedQuantity <= 0}
              >
                Agregar a Factura
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Items en Compra</p>
            <div className="max-h-40 overflow-y-auto space-y-2">
              {items.map((item, i) => (
                <div key={i} className="flex justify-between items-center p-3 bg-white border border-slate-100 rounded-xl">
                  <div>
                    <p className="text-sm font-bold">{item.productName}</p>
                    <p className="text-[10px] text-slate-400 font-mono">
                      {formatNumber(item.quantity)} x {formatCurrency(item.unitPrice)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <p className="text-sm font-black text-slate-900">{formatCurrency(item.quantity * item.unitPrice)}</p>
                    <button type="button" onClick={() => removeItem(i)} className="text-rose-500 hover:text-rose-700">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
              {items.length === 0 && <p className="text-center py-4 text-slate-400 text-xs italic">Lista vacía</p>}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 flex justify-between items-center">
            <div>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Total Compra</p>
              <p className="text-2xl font-black text-orange-600">{formatCurrency(total)}</p>
            </div>
            <button 
              type="submit"
              disabled={items.length === 0}
              className="px-8 py-3 bg-orange-600 text-white rounded-xl font-bold shadow-lg shadow-orange-100 disabled:opacity-50 hover:bg-orange-700 transition-all"
            >
              Registrar Compra
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
