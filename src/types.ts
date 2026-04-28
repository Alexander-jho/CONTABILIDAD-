export type UnitType = 'kg' | 'unit';
export type ProductStatus = 'active' | 'inactive';
export type ProductType = 'normal' | 'production';
export type PaymentType = 'cash' | 'credit';
export type TransactionType = 'entry' | 'exit';

export interface Product {
  id: string;
  name: string;
  category: string;
  unitType: UnitType;
  salePrice: number;
  cost: number;
  status: ProductStatus;
  type: ProductType;
  currentStock: number;
}

export interface PurchaseItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface Purchase {
  id: string;
  invoiceNumber: string;
  supplier: string;
  date: any; // Timestamp
  items: PurchaseItem[];
  paymentType: PaymentType;
  total: number;
  createdAt: any;
}

export interface SaleItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  costAtSale: number;
}

export interface Sale {
  id: string;
  invoiceNumber: string;
  client: string;
  date: any;
  items: SaleItem[];
  total: number;
  discount: number; // New field
  netTotal: number; // Final amount after discount
  profit: number;
  paymentType: PaymentType;
  createdAt: any;
  createdBy?: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  role: 'admin' | 'employee';
  name: string;
}

export interface Production {
  id: string;
  date: any;
  baseProductId: string;
  baseProductName: string;
  baseQuantity: number;
  generatedProducts: {
    productId: string;
    productName: string;
    quantity: number;
    costAssigned: number;
  }[];
  totalCost: number;
  createdAt: any;
}

export interface Transaction {
  id: string;
  date: any;
  type: TransactionType;
  amount: number;
  description: string;
  category: string;
  referenceId?: string;
  createdAt: any;
}

export interface Employee {
  id: string;
  name: string;
  balance: number;
  createdAt: any;
}

export interface EmployeeAdvance {
  id: string;
  employeeId: string;
  date: any;
  amount: number;
  description: string;
  createdAt: any;
}
