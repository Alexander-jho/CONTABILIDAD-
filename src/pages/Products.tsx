import { useEffect, useState, FormEvent } from "react";
import { Plus, Search, Edit2, Trash2, Filter, MoreVertical, Package, Info } from "lucide-react";
import { ProductService } from "../services/erpService";
import { Product, UnitType, ProductStatus, ProductType } from "../types";
import { CATEGORIES } from "../constants";
import { Modal } from "../components/Modal";
import { cn, formatCurrency, formatNumber } from "../lib/utils";

export default function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    category: CATEGORIES[0],
    unitType: "kg" as UnitType,
    salePrice: 0,
    cost: 0,
    status: "active" as ProductStatus,
    type: "normal" as ProductType
  });

  useEffect(() => {
    return ProductService.subscribe(setProducts);
  }, []);

  const handleOpenModal = (p?: Product) => {
    if (p) {
      setEditingProduct(p);
      setFormData({
        name: p.name,
        category: p.category,
        unitType: p.unitType,
        salePrice: p.salePrice,
        cost: p.cost,
        status: p.status,
        type: p.type
      });
    } else {
      setEditingProduct(null);
      setFormData({
        name: "",
        category: CATEGORIES[0],
        unitType: "kg",
        salePrice: 0,
        cost: 0,
        status: "active",
        type: "normal"
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      if (editingProduct) {
        await ProductService.update(editingProduct.id, formData);
      } else {
        await ProductService.create(formData);
      }
      setIsModalOpen(false);
    } catch (error) {
      console.error(error);
      alert("Error saving product");
    }
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Inventario</h1>
          <p className="text-slate-500">Gestión de productos y existencias</p>
        </div>
        <button 
          onClick={() => handleOpenModal()}
          className="bg-orange-600 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-orange-700 shadow-lg shadow-orange-200 transition-all active:scale-95"
        >
          <Plus size={20} />
          Nuevo Producto
        </button>
      </header>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex gap-4 items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Buscar por nombre o categoría..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-orange-500 transition-all text-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className="p-2.5 text-slate-500 hover:bg-slate-100 rounded-xl transition-colors">
          <Filter size={20} />
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-slate-50 text-slate-400 text-xs uppercase tracking-wider">
              <th className="px-6 py-4 font-medium">Producto</th>
              <th className="px-6 py-4 font-medium">Categoría</th>
              <th className="px-6 py-4 font-medium">Tipo</th>
              <th className="px-6 py-4 font-medium text-right">Costo</th>
              <th className="px-6 py-4 font-medium text-right">Venta</th>
              <th className="px-6 py-4 font-medium text-center">Stock</th>
              <th className="px-6 py-4 font-medium text-center">Estado</th>
              <th className="px-6 py-4 font-medium text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredProducts.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50/50 transition-colors group">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center font-bold text-lg", 
                      p.type === 'production' ? "bg-amber-100 text-amber-600" : "bg-slate-100 text-slate-600")}>
                      {p.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">{p.name}</p>
                      <p className="text-xs text-slate-400">{p.unitType === 'kg' ? 'Kilogramos' : 'Unidades'}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold uppercase tracking-wide">
                    {p.category}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm font-medium">
                  {p.type === 'production' ? (
                    <span className="text-amber-600 flex items-center gap-1">
                      <Package size={14} /> Producción
                    </span>
                  ) : (
                    <span className="text-slate-500">Normal</span>
                  )}
                </td>
                <td className="px-6 py-4 text-right font-mono text-sm text-slate-500">
                  {formatCurrency(p.cost)}
                </td>
                <td className="px-6 py-4 text-right font-mono text-sm font-bold text-slate-900">
                  {formatCurrency(p.salePrice)}
                </td>
                <td className="px-6 py-4 text-center">
                  <span className={cn("font-bold font-mono", p.currentStock <= 5 ? "text-rose-600" : "text-emerald-600")}>
                    {formatNumber(p.currentStock)}
                  </span>
                  <span className="text-[10px] text-slate-400 ml-1 uppercase">{p.unitType}</span>
                </td>
                <td className="px-6 py-4 text-center">
                  <span className={cn("px-2 py-0.5 rounded-md text-[10px] font-black uppercase",
                    p.status === 'active' ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-400")}>
                    {p.status === 'active' ? 'ACTIVO' : 'INACTIVO'}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-2 group-hover:opacity-100 opacity-0 transition-opacity">
                    <button 
                      onClick={() => handleOpenModal(p)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button 
                      onClick={() => ProductService.delete(p.id)}
                      className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredProducts.length === 0 && (
          <div className="py-20 text-center text-slate-400">
            <Package size={48} className="mx-auto mb-3 opacity-20" />
            <p>No se encontraron productos</p>
          </div>
        )}
      </div>

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title={editingProduct ? "Editar Producto" : "Nuevo Producto"}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Nombre</label>
            <input 
              required
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all outline-none"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Categoría</label>
              <select 
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500 transition-all outline-none bg-white"
                value={formData.category}
                onChange={(e) => setFormData({...formData, category: e.target.value})}
              >
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Unidad</label>
              <div className="flex p-1 bg-slate-100 rounded-xl">
                <button 
                  type="button"
                  onClick={() => setFormData({...formData, unitType: 'kg'})}
                  className={cn("flex-1 py-1.5 text-xs font-bold rounded-lg transition-all", 
                    formData.unitType === 'kg' ? "bg-white shadow-sm text-orange-600" : "text-slate-500")}
                >
                  KG
                </button>
                <button 
                  type="button"
                  onClick={() => setFormData({...formData, unitType: 'unit'})}
                  className={cn("flex-1 py-1.5 text-xs font-bold rounded-lg transition-all", 
                    formData.unitType === 'unit' ? "bg-white shadow-sm text-orange-600" : "text-slate-500")}
                >
                  UND
                </button>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Precio Venta</label>
              <input 
                type="number"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200"
                value={formData.salePrice}
                onChange={(e) => setFormData({...formData, salePrice: Number(e.target.value)})}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Costo (Ref)</label>
              <input 
                type="number"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200"
                value={formData.cost}
                onChange={(e) => setFormData({...formData, cost: Number(e.target.value)})}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Estado</label>
              <select 
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white"
                value={formData.status}
                onChange={(e) => setFormData({...formData, status: e.target.value as ProductStatus})}
              >
                <option value="active">Activo</option>
                <option value="inactive">Inactivo</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Tipo</label>
              <select 
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white"
                value={formData.type}
                onChange={(e) => setFormData({...formData, type: e.target.value as ProductType})}
              >
                <option value="normal">Normal</option>
                <option value="production">Producción</option>
              </select>
            </div>
          </div>
          <button 
            type="submit"
            className="w-full py-3 bg-orange-600 text-white rounded-xl font-bold shadow-lg shadow-orange-100 hover:bg-orange-700 transition-all mt-4"
          >
            {editingProduct ? "Actualizar Producto" : "Crear Producto"}
          </button>
        </form>
      </Modal>
    </div>
  );
}
