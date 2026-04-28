import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  addDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  runTransaction,
  serverTimestamp,
  Timestamp,
  increment,
  writeBatch
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { 
  Product, 
  Purchase, 
  Sale, 
  Production, 
  Transaction, 
  Employee, 
  EmployeeAdvance,
  PurchaseItem,
  SaleItem,
  UserProfile
} from "../types";

// --- HELPERS ---

async function getNextCounter(prefix: string, name: string): Promise<string> {
  const counterRef = doc(db, "counters", name);
  return await runTransaction(db, async (transaction) => {
    const counterDoc = await transaction.get(counterRef);
    let nextVal = 1;
    if (counterDoc.exists()) {
      nextVal = counterDoc.data().lastNumber + 1;
    }
    transaction.set(counterRef, { lastNumber: nextVal }, { merge: true });
    return `${prefix}-${nextVal.toString().padStart(4, '0')}`;
  });
}

// --- PRODUCT SERVICE ---

export const ProductService = {
  async getAll() {
    const q = query(collection(db, "products"), orderBy("name"));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Product));
  },

  subscribe(callback: (products: Product[]) => void) {
    const q = query(collection(db, "products"), orderBy("name"));
    return onSnapshot(q, (snapshot) => {
      callback(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Product)));
    });
  },

  async create(product: Omit<Product, 'id' | 'currentStock'>) {
    return await addDoc(collection(db, "products"), {
      ...product,
      currentStock: 0,
      createdAt: serverTimestamp()
    });
  },

  async update(id: string, updates: Partial<Product>) {
    const ref = doc(db, "products", id);
    await updateDoc(ref, updates);
  },

  async delete(id: string) {
    // Check for movements? 
    // Simplified: check if product is used in collections (this is expensive in Firestore)
    // Maybe just mark inactive as per requirements or throw if they exist
    await deleteDoc(doc(db, "products", id));
  }
};

// --- PURCHASE SERVICE ---

export const PurchaseService = {
  async create(purchase: Omit<Purchase, 'id' | 'invoiceNumber' | 'createdAt'>) {
    const batch = writeBatch(db);
    const invoiceNumber = await getNextCounter('COMP', 'purchases');
    
    const purchaseRef = doc(collection(db, "purchases"));
    const data = {
      ...purchase,
      invoiceNumber,
      createdAt: serverTimestamp()
    };
    
    batch.set(purchaseRef, data);
    
    // Update inventory
    purchase.items.forEach(item => {
      const productRef = doc(db, "products", item.productId);
      batch.update(productRef, {
        currentStock: increment(item.quantity),
        cost: item.unitPrice // Update cost to last purchase price
      });
    });

    // Create financial transaction
    const txRef = doc(collection(db, "transactions"));
    batch.set(txRef, {
      date: purchase.date,
      type: 'exit',
      amount: purchase.total,
      description: `Compra ${invoiceNumber} - ${purchase.supplier}`,
      category: 'Compra',
      referenceId: purchaseRef.id,
      createdAt: serverTimestamp()
    });

    await batch.commit();
    return purchaseRef.id;
  },

  subscribe(callback: (purchases: Purchase[]) => void) {
    const q = query(collection(db, "purchases"), orderBy("date", "desc"));
    return onSnapshot(q, (snapshot) => {
      callback(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Purchase)));
    });
  }
};

// --- SALE SERVICE ---

export const SaleService = {
  async create(sale: Omit<Sale, 'id' | 'invoiceNumber' | 'createdAt'>) {
    const batch = writeBatch(db);
    const invoiceNumber = await getNextCounter('VENT', 'sales');
    
    const saleRef = doc(collection(db, "sales"));
    const data = {
      ...sale,
      invoiceNumber,
      createdAt: serverTimestamp()
    };
    
    batch.set(saleRef, data);
    
    // Update inventory
    sale.items.forEach(item => {
      const productRef = doc(db, "products", item.productId);
      batch.update(productRef, {
        currentStock: increment(-item.quantity)
      });
    });

    // Create financial transaction with netTotal
    const txRef = doc(collection(db, "transactions"));
    batch.set(txRef, {
      date: sale.date,
      type: 'entry',
      amount: sale.netTotal,
      description: `Venta ${invoiceNumber} - ${sale.client}${sale.discount > 0 ? ' (Dscto aplicado)' : ''}`,
      category: 'Venta',
      referenceId: saleRef.id,
      createdAt: serverTimestamp()
    });

    await batch.commit();
    return saleRef.id;
  },

  subscribe(callback: (sales: Sale[]) => void) {
    const q = query(collection(db, "sales"), orderBy("date", "desc"));
    return onSnapshot(q, (snapshot) => {
      callback(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Sale)));
    });
  }
};

// --- PRODUCTION SERVICE ---

export const ProductionService = {
  async create(prod: Omit<Production, 'id' | 'createdAt'>) {
    const batch = writeBatch(db);
    const prodRef = doc(collection(db, "production"));
    
    batch.set(prodRef, {
      ...prod,
      createdAt: serverTimestamp()
    });

    // 1. Remove base product
    const baseRef = doc(db, "products", prod.baseProductId);
    batch.update(baseRef, {
      currentStock: increment(-prod.baseQuantity)
    });

    // 2. Add generated products
    prod.generatedProducts.forEach(item => {
      const genRef = doc(db, "products", item.productId);
      batch.update(genRef, {
        currentStock: increment(item.quantity),
        cost: item.costAssigned // Cost distributed as per requirement
      });
    });

    await batch.commit();
    return prodRef.id;
  },

  subscribe(callback: (prods: Production[]) => void) {
    const q = query(collection(db, "production"), orderBy("date", "desc"));
    return onSnapshot(q, (snapshot) => {
      callback(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Production)));
    });
  }
};

// --- FINANCE SERVICE ---

export const FinanceService = {
  subscribeTransactions(callback: (txs: Transaction[]) => void) {
    const q = query(collection(db, "transactions"), orderBy("date", "desc"));
    return onSnapshot(q, (snapshot) => {
      callback(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Transaction)));
    });
  },

  async createManualEntry(tx: Omit<Transaction, 'id' | 'createdAt'>) {
    return await addDoc(collection(db, "transactions"), {
      ...tx,
      createdAt: serverTimestamp()
    });
  }
};

// --- EMPLOYEE SERVICE ---

export const EmployeeService = {
  subscribe(callback: (employees: Employee[]) => void) {
    const q = query(collection(db, "employees"), orderBy("name"));
    return onSnapshot(q, (snapshot) => {
      callback(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Employee)));
    });
  },

  async create(name: string) {
    return await addDoc(collection(db, "employees"), {
      name,
      balance: 0,
      createdAt: serverTimestamp()
    });
  },

  async addAdvance(advance: Omit<EmployeeAdvance, 'id' | 'createdAt'>) {
    const batch = writeBatch(db);
    const advRef = doc(collection(db, "employeeAdvances"));
    batch.set(advRef, {
      ...advance,
      createdAt: serverTimestamp()
    });

    const empRef = doc(db, "employees", advance.employeeId);
    batch.update(empRef, {
      balance: increment(advance.amount)
    });

    // Also a cash flow exit
    const txRef = doc(collection(db, "transactions"));
    batch.set(txRef, {
      date: advance.date,
      type: 'exit',
      amount: advance.amount,
      description: `Adelanto nómina: ${advance.description}`,
      category: 'Adelanto Nómina',
      referenceId: advRef.id,
      createdAt: serverTimestamp()
    });

    await batch.commit();
  }
};

// --- USER SERVICE ---
export const UserService = {
  async getProfile(uid: string) {
    const docRef = doc(db, "users", uid);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) return docSnap.data() as UserProfile;
    return null;
  },

  async createProfile(profile: UserProfile) {
    await setDoc(doc(db, "users", profile.uid), profile);
  },

  subscribeEmployees(callback: (users: UserProfile[]) => void) {
    const q = query(collection(db, "users"), where("role", "==", "employee"));
    return onSnapshot(q, (snapshot) => {
      callback(snapshot.docs.map(d => d.data() as UserProfile));
    });
  }
};
