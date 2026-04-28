import { useEffect, useState, FormEvent } from "react";
import { Plus, Users, Wallet, Calendar, History, DollarSign } from "lucide-react";
import { EmployeeService } from "../services/erpService";
import { Employee } from "../types";
import { Modal } from "../components/Modal";
import { formatCurrency, cn } from "../lib/utils";
import { format } from "date-fns";

export default function Employees() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isEmpModalOpen, setIsEmpModalOpen] = useState(false);
  const [isAdvModalOpen, setIsAdvModalOpen] = useState(false);
  
  const [newEmpName, setNewEmpName] = useState("");
  const [selectedEmpId, setSelectedEmpId] = useState("");
  const [advData, setAdvData] = useState({
    date: new Date().toISOString().split('T')[0],
    amount: 0,
    description: "Adelanto de quincena"
  });

  useEffect(() => {
    return EmployeeService.subscribe(setEmployees);
  }, []);

  const handleCreateEmp = async (e: FormEvent) => {
    e.preventDefault();
    if (!newEmpName) return;
    await EmployeeService.create(newEmpName);
    setNewEmpName("");
    setIsEmpModalOpen(false);
  };

  const handleAddAdvance = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedEmpId || advData.amount <= 0) return;
    
    await EmployeeService.addAdvance({
      employeeId: selectedEmpId,
      date: new Date(advData.date),
      amount: advData.amount,
      description: advData.description
    });
    
    setIsAdvModalOpen(false);
    setSelectedEmpId("");
    setAdvData({
      date: new Date().toISOString().split('T')[0],
      amount: 0,
      description: "Adelanto de quincena"
    });
  };

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Empleados</h1>
          <p className="text-slate-500">Control de nómina, adelantos y saldos</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => setIsEmpModalOpen(true)}
            className="px-4 py-2 bg-white text-slate-700 border border-slate-200 rounded-xl font-bold text-sm shadow-sm hover:bg-slate-50 transition-all"
          >
            Nuevo Empleado
          </button>
          <button 
            onClick={() => setIsAdvModalOpen(true)}
            className="bg-slate-900 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-slate-800 shadow-lg transition-all active:scale-95 text-sm"
          >
            <Plus size={18} />
            Registrar Adelanto
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {employees.map((emp) => (
          <div key={emp.id} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <Users size={64} />
            </div>
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold text-xl uppercase">
                {emp.name.charAt(0)}
              </div>
              <div>
                <h3 className="font-bold text-lg text-slate-900">{emp.name}</h3>
                <p className="text-xs text-slate-400">Desde el {format(emp.createdAt?.toDate ? emp.createdAt.toDate() : new Date(), "MMM yyyy")}</p>
              </div>
            </div>
            <div className="bg-slate-50 p-4 rounded-xl">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Saldo Adeudado / Adelantos</p>
              <div className="flex justify-between items-end">
                <span className="text-2xl font-black text-rose-600">{formatCurrency(emp.balance)}</span>
                <button 
                  onClick={() => { setSelectedEmpId(emp.id); setIsAdvModalOpen(true); }}
                  className="text-slate-400 hover:text-slate-900 transition-colors"
                >
                  <DollarSign size={18} />
                </button>
              </div>
            </div>
          </div>
        ))}
        {employees.length === 0 && (
          <div className="col-span-full py-20 text-center text-slate-300 border-2 border-dashed border-slate-100 rounded-2xl">
             <Users size={40} className="mx-auto mb-2" />
             <p>No hay empleados registrados</p>
          </div>
        )}
      </div>

      {/* Modals */}
      <Modal isOpen={isEmpModalOpen} onClose={() => setIsEmpModalOpen(false)} title="Nuevo Empleado">
        <form onSubmit={handleCreateEmp} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Nombre Completo</label>
            <input 
              required
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200"
              value={newEmpName}
              onChange={(e) => setNewEmpName(e.target.value)}
              placeholder="Ej: Juan Pérez"
            />
          </div>
          <button type="submit" className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold shadow-lg">
            Crear Registro
          </button>
        </form>
      </Modal>

      <Modal isOpen={isAdvModalOpen} onClose={() => setIsAdvModalOpen(false)} title="Nuevo Adelanto">
        <form onSubmit={handleAddAdvance} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Empleado</label>
            <select 
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white"
              value={selectedEmpId}
              onChange={(e) => setSelectedEmpId(e.target.value)}
              required
            >
              <option value="">Seleccionar Empleado...</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Fecha</label>
              <input 
                type="date"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200"
                value={advData.date}
                onChange={(e) => setAdvData({...advData, date: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Monto</label>
              <input 
                type="number"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200"
                value={advData.amount || ""}
                onChange={(e) => setAdvData({...advData, amount: Number(e.target.value)})}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Descripción</label>
            <input 
              required
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200"
              value={advData.description}
              onChange={(e) => setAdvData({...advData, description: e.target.value})}
            />
          </div>
          <button type="submit" className="w-full py-3 bg-rose-600 text-white rounded-xl font-bold shadow-lg">
            Registrar Adelanto
          </button>
        </form>
      </Modal>
    </div>
  );
}
