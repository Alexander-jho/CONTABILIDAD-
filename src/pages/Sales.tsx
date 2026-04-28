import { useEffect, useState, FormEvent } from "react";
import { Plus, TrendingUp, Calendar, User, Package, Trash2, Info } from "lucide-react";
import { SaleService, ProductService } from "../services/erpService";
import { Product, Sale, SaleItem, PaymentType } from "../types";
import { Modal } from "../components/Modal";
import { formatCurrency, formatNumber, cn } from "../lib/utils";
import { format } from "date-fns";

export default function Sales() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Form State
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [client, setClient] = useState("");
  const [paymentType, setPaymentType] = useState<PaymentType>("cash");
  const [items, setItems] = useState<SaleItem[]>([]);
  const [discount, setDiscount] = useState(0);
  
  // Selection State
  const [selectedProductId, setSelectedProductId] = useState("");
  const [selectedQuantity, setSelectedQuantity] = useState(0);

  useEffect(() => {
    const unsubS = SaleService.subscribe(setSales);
    const unsubProd = ProductService.subscribe(setProducts);
    return () => { unsubS(); unsubProd(); };
  }, []);

  const selectedProduct = products.find(p => p.id === selectedProductId);

  const addItem = () => {
    if (!selectedProductId || selectedQuantity <= 0 || !selectedProduct) return;
    
    // Inventory validation
    if (selectedQuantity > selectedProduct.currentStock) {
      alert(`Stock insuficiente! Solo hay ${selectedProduct.currentStock} ${selectedProduct.unitType} disponibles.`);
      return;
    }

    setItems([...items, {
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      quantity: selectedQuantity,
      price: selectedProduct.salePrice,
      costAtSale: selectedProduct.cost
    }]);
    
    setSelectedProductId("");
    setSelectedQuantity(0);
  };

  const removeItem = (idx: number) => {
    setItems(items.filter((_, i) => i !== idx));
  };

  const total = items.reduce((acc, item) => acc + (item.quantity * item.price), 0);
  const netTotal = Math.max(0, total - discount);
  const totalProfit = items.reduce((acc, item) => acc + (item.quantity * (item.price - item.costAtSale)), 0) - discount;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    
    try {
      await SaleService.create({
        client,
        date: new Date(date),
        items,
        total,
        discount,
        netTotal,
        profit: totalProfit,
        paymentType,
      });
      setIsModalOpen(false);
      setItems([]);
      setClient("");
      setDiscount(0);
    } catch (error) {
      console.error(error);
      alert("Error al registrar venta");
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Ventas</h1>
          <p className="text-slate-500">Salida de productos y facturación interna</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-orange-600 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-orange-700 shadow-lg shadow-orange-200 transition-all active:scale-95"
        >
          <Plus size={20} />
          Nueva Venta
        </button>
      </header>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-slate-50 text-slate-400 text-xs uppercase tracking-wider">
              <th className="px-6 py-4 font-medium">Factura #</th>
              <th className="px-6 py-4 font-medium">Fecha</th>
              <th className="px-6 py-4 font-medium">Cliente</th>
              <th className="px-6 py-4 font-medium text-center">Items</th>
              <th className="px-6 py-4 text-right">Utilidad</th>
              <th className="px-6 py-4 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sales.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-6 py-4 font-mono text-orange-600 font-bold">{s.invoiceNumber}</td>
                <td className="px-6 py-4 text-sm text-slate-600">
                  {format(s.date?.toDate ? s.date.toDate() : new Date(s.date), "dd/MM/yyyy")}
                </td>
                <td className="px-6 py-4 text-sm font-semibold">{s.client}</td>
                <td className="px-6 py-4 text-center text-sm">{s.items.length}</td>
                <td className="px-6 py-4 text-right text-emerald-600 font-bold text-sm">
                  {formatCurrency(s.profit)}
                </td>
                <td className="px-6 py-4 text-right font-bold text-slate-900">
                  {formatCurrency(s.total)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {sales.length === 0 && (
          <div className="py-20 text-center text-slate-400">
            <TrendingUp size={48} className="mx-auto mb-3 opacity-20" />
            <p>No se han registrado ventas</p>
          </div>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Nueva Venta">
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
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Cliente</label>
            <input 
              required
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200"
              value={client}
              onChange={(e) => setClient(e.target.value)}
              placeholder="Nombre del cliente"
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
                {products.filter(p => p.status === 'active').map(p => (
                  <option key={p.id} value={p.id} disabled={p.currentStock <= 0}>
                    {p.name} - Stock: {p.currentStock}{p.unitType} ({formatCurrency(p.salePrice)})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3 items-center">
                <div className="relative">
                  <input 
                    type="number"
                    placeholder="Cantidad"
                    max={selectedProduct?.currentStock}
                    step={selectedProduct?.unitType === 'kg' ? "0.01" : "1"}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
                    value={selectedQuantity || ""}
                    onChange={(e) => setSelectedQuantity(Number(e.target.value))}
                  />
                </div>
                <button 
                  type="button"
                  onClick={addItem}
                  className="w-full py-2.5 bg-slate-200 text-slate-700 rounded-xl font-bold text-sm hover:bg-slate-300 transition-colors"
                  disabled={!selectedProductId || selectedQuantity <= 0}
                >
                  Agregar Item
                </button>
              </div>
              {selectedProduct && selectedProduct.currentStock <= 0 && (
                <p className="text-[10px] text-rose-500 font-bold flex items-center gap-1">
                  <Info size={10} /> Sin existencias disponibles para este producto.
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Detalle Venta</p>
            <div className="max-h-40 overflow-y-auto space-y-2">
              {items.map((item, i) => (
                <div key={i} className="flex justify-between items-center p-3 bg-white border border-slate-100 rounded-xl">
                  <div>
                    <p className="text-sm font-bold">{item.productName}</p>
                    <p className="text-[10px] text-slate-400 font-mono">
                      {formatNumber(item.quantity)} x {formatCurrency(item.price)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <p className="text-sm font-black text-slate-900">{formatCurrency(item.quantity * item.price)}</p>
                    <button type="button" onClick={() => removeItem(i)} className="text-rose-500 hover:text-rose-700">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
              {items.length === 0 && <p className="text-center py-4 text-slate-400 text-xs italic">Aún no hay productos</p>}
            </div>
          </div>

          <div className="bg-orange-50 p-4 rounded-xl space-y-3 border border-orange-100">
            <div className="flex justify-between items-end">
              <div>
                <p className="text-[10px] text-orange-600 font-black uppercase tracking-widest leading-none mb-1">Subtotal</p>
                <p className="text-xl font-bold text-slate-600 leading-none">{formatCurrency(total)}</p>
              </div>
              <div className="w-1/3">
                <label className="block text-[10px] font-black text-orange-600 uppercase tracking-widest mb-1">Descuento</label>
                <input 
                  type="number"
                  className="w-full px-3 py-1.5 rounded-lg border border-orange-200 bg-white text-sm font-bold text-rose-600"
                  value={discount || ""}
                  onChange={(e) => setDiscount(Number(e.target.value))}
                />
              </div>
            </div>
            
            <div className="flex justify-between items-end pt-2 border-t border-orange-200">
              <div>
                <p className="text-[10px] text-orange-600 font-black uppercase tracking-widest leading-none mb-1">Total Neto</p>
                <p className="text-3xl font-black text-slate-900 leading-none">{formatCurrency(netTotal)}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-emerald-600 font-black uppercase tracking-widest leading-none mb-1">Utilidad Final</p>
                <p className="text-lg font-bold text-emerald-600 leading-none">{formatCurrency(totalProfit)}</p>
              </div>
            </div>
          </div>

          <button 
            type="submit"
            disabled={items.length === 0}
            className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold shadow-xl hover:bg-slate-800 transition-all disabled:opacity-50"
          >
            Finalizar Venta
          </button>
        </form>
      </Modal>
    </div>
  );
}
