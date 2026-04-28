import { useState, FormEvent } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../lib/firebase";
import { UserService } from "../services/erpService";
import { LogIn, Key, Mail, Loader2 } from "lucide-react";
import { motion } from "motion/react";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    
    try {
      let userCred;
      try {
        userCred = await signInWithEmailAndPassword(auth, email, password);
      } catch (authErr: any) {
        console.log("Auth Error Code:", authErr.code);
        // Bootstrap admin if it doesn't exist (modern Firebase uses invalid-credential for both)
        if ((authErr.code === 'auth/user-not-found' || authErr.code === 'auth/invalid-credential') && email === "alex.b19h@gmail.com" && password === "060224Jc!") {
          const { createUserWithEmailAndPassword } = await import("firebase/auth");
          try {
            userCred = await createUserWithEmailAndPassword(auth, email, password);
          } catch (createErr: any) {
            // If creation fails because it actually exists but password was wrong (and it was invalid-credential)
            if (createErr.code === 'auth/email-already-in-use') {
              throw new Error("Contraseña incorrecta para el administrador.");
            }
            throw createErr;
          }
        } else {
          throw authErr;
        }
      }

      // Verify profile
      const profile = await UserService.getProfile(userCred.user.uid);
      if (!profile) {
        // If it's the admin, create profile automatically
        if (email === "alex.b19h@gmail.com") {
          await UserService.createProfile({
            uid: userCred.user.uid,
            email,
            role: 'admin',
            name: "Admin Principal"
          });
        } else {
          setError("Perfil de usuario no encontrado.");
          setLoading(false);
          return;
        }
      }
    } catch (err: any) {
      console.error(err);
      setError("Credenciales incorrectas o problema de conexión.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100"
      >
        <div className="bg-orange-600 p-10 text-center">
          <div className="w-20 h-20 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center mx-auto mb-6 text-white rotate-3">
            <LogIn size={40} />
          </div>
          <h1 className="text-3xl font-black text-white">FoodFlow ERP</h1>
          <p className="text-orange-100 mt-2 text-sm">Control total de su negocio de alimentos</p>
        </div>

        <form onSubmit={handleLogin} className="p-10 space-y-6">
          {error && (
            <div className="p-4 bg-rose-50 text-rose-600 text-sm font-bold rounded-xl border border-rose-100 animate-pulse">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Mail size={12} /> Correo Electrónico
              </label>
              <input 
                type="email"
                required
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500 outline-none transition-all"
                placeholder="nombre@ejemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Key size={12} /> Contraseña
              </label>
              <input 
                type="password"
                required
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500 outline-none transition-all"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button 
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-slate-900 text-white rounded-xl font-black shadow-xl hover:bg-slate-800 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
          >
            {loading ? <Loader2 size={24} className="animate-spin" /> : "Iniciar Sesión"}
          </button>
          
          <p className="text-center text-[10px] text-slate-400 uppercase tracking-widest">
            Acceso restringido para personal autorizado
          </p>
        </form>
      </motion.div>
    </div>
  );
}
