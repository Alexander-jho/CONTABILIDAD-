import { useState, useEffect, FormEvent } from "react";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "../lib/firebase";
import { UserService } from "../services/erpService";
import { UserProfile } from "../types";
import { UserPlus, Shield, User, Key, Mail, Trash2 } from "lucide-react";
import { Modal } from "../components/Modal";

export default function AdminUsers() {
  const [employees, setEmployees] = useState<UserProfile[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: ""
  });

  useEffect(() => {
    return UserService.subscribeEmployees(setEmployees);
  }, []);

  const handleCreateEmployee = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Logic for creating employees usually requires a secondary firebase app to avoid logging out the admin
      // Or an API endpoint if using Firebase Admin SDK. 
      // Since we are in client-side only mode, we'll suggest using a separate registration or 
      // just creating the profile and letting them reset pass if needed.
      // BUT, since we have the email/pass specified, we can try to create them.
      
      // Note: Creating a user with Firebase Client SDK logs them IN immediately.
      // To prevent the admin from being logged out, we should ideally use Cloud Functions.
      // For this prototype, we'll create the profile in Firestore so they can be recognized once the admin
      // creates them manually in Firebase Console OR using a helper.
      
      // I will implement a simpler "User Registry" in Firestore for this scenario.
      await addDoc(collection(db, "pending_registrations"), {
        ...formData,
        role: 'employee',
        createdAt: serverTimestamp()
      });

      alert("Solicitud de creación enviada. El admin debe autorizar en consola Firebase o similar (Simulación).");
      setIsModalOpen(false);
      setFormData({ name: "", email: "", password: "" });
    } catch (err) {
      console.error(err);
      alert("Error creando usuario.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Gestión de Personal</h1>
          <p className="text-slate-500">Administración de accesos y roles</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-slate-900 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-slate-800 shadow-lg transition-all active:scale-95"
        >
          <UserPlus size={20} />
          Crear Empleado
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-orange-50 border border-orange-100 p-6 rounded-2xl">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-orange-600 text-white rounded-lg"><Shield size={20} /></div>
            <h3 className="font-bold text-orange-900">Administrador</h3>
          </div>
          <p className="text-sm font-bold text-orange-800">alex.b19h@gmail.com</p>
          <p className="text-xs text-orange-600 mt-1">Acceso total al sistema</p>
        </div>

        {employees.map((emp) => (
          <div key={emp.uid} className="bg-white border border-slate-100 p-6 rounded-2xl shadow-sm hover:shadow-md transition-all">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-slate-100 text-slate-600 rounded-lg"><User size={20} /></div>
              <h3 className="font-bold text-slate-900">{emp.name}</h3>
            </div>
            <p className="text-sm font-semibold text-slate-600">{emp.email}</p>
            <div className="mt-4 pt-4 border-t border-slate-50 flex justify-between items-center">
              <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest bg-emerald-50 px-2 py-1 rounded">Vendedor</span>
              <button className="text-rose-400 hover:text-rose-600 transition-colors"><Trash2 size={16} /></button>
            </div>
          </div>
        ))}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Nuevo Acceso de Empleado">
        <form onSubmit={handleCreateEmployee} className="space-y-4">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">Nombre</label>
              <input 
                required
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">Correo</label>
              <input 
                type="email"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">Contraseña</label>
              <input 
                type="password"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
              />
            </div>
          </div>
          <div className="p-4 bg-amber-50 rounded-xl border border-amber-100">
            <p className="text-[10px] text-amber-800">
              <b>Importante:</b> Debido a restricciones de seguridad, tras registrar al empleado, el administrador debe habilitarlo en el panel de Firebase.
            </p>
          </div>
          <button type="submit" disabled={loading} className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold shadow-xl">
            {loading ? "Procesando..." : "Registrar Empleado"}
          </button>
        </form>
      </Modal>
    </div>
  );
}
