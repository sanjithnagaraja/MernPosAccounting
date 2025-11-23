// Referenced from javascript_database blueprint - updated for complete POS system
import {
  users,
  products,
  inventoryLots,
  inventoryTransactions,
  customers,
  invoices,
  invoiceItems,
  creditNotes,
  expenses,
  auditLogs,
  type User,
  type InsertUser,
  type Product,
  type InsertProduct,
  type InventoryLot,
  type InsertInventoryLot,
  type InsertInventoryTransaction,
  type Customer,
  type InsertCustomer,
  type Invoice,
  type InsertInvoice,
  type InsertInvoiceItem,
  type CreditNote,
  type InsertCreditNote,
  type Expense,
  type InsertExpense,
  type InsertAuditLog,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, isNull, sql, desc, asc, gte, lte } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Products
  getAllProducts(): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: number, product: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: number): Promise<void>;
  updateProductStock(id: number, stockQty: string): Promise<void>;

  // Inventory Lots
  getAllInventoryLots(): Promise<(InventoryLot & { productName: string })[]>;
  getOpenLotsForProduct(productId: number): Promise<InventoryLot[]>;
  createInventoryLot(lot: InsertInventoryLot): Promise<InventoryLot>;
  updateLotQuantity(id: number, quantity: string): Promise<void>;
  updateLotStatus(id: number, status: "open" | "exhausted"): Promise<void>;

  // Inventory Transactions
  createInventoryTransaction(transaction: InsertInventoryTransaction): Promise<void>;

  // Customers
  getAllCustomers(): Promise<Customer[]>;
  getCustomer(id: number): Promise<Customer | undefined>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  updateCustomer(id: number, customer: Partial<InsertCustomer>): Promise<Customer | undefined>;
  deleteCustomer(id: number): Promise<void>;
  updateCustomerBalance(id: number, balance: string): Promise<void>;

  // Invoices
  getAllInvoices(): Promise<Invoice[]>;
  getInvoice(id: number): Promise<Invoice | undefined>;
  createInvoice(invoice: InsertInvoice): Promise<Invoice>;
  deleteInvoice(id: number): Promise<void>;
  generateInvoiceNumber(): Promise<string>;

  // Invoice Items
  createInvoiceItem(item: InsertInvoiceItem): Promise<void>;
  getInvoiceItems(invoiceId: number): Promise<any[]>;

  // Credit Notes
  getAllCreditNotes(): Promise<(CreditNote & { invoiceNumber: string })[]>;
  createCreditNote(note: InsertCreditNote): Promise<CreditNote>;
  generateCreditNoteNumber(): Promise<string>;

  // Expenses
  getAllExpenses(): Promise<Expense[]>;
  createExpense(expense: InsertExpense): Promise<Expense>;

  // Audit Logs
  createAuditLog(log: InsertAuditLog): Promise<void>;

  // Dashboard & Reports
  getDashboardStats(): Promise<any>;
  getRecentInvoices(limit: number): Promise<any[]>;
  getLowStockProducts(threshold: number): Promise<Product[]>;
  getSalesSummary(dateFrom: Date, dateTo: Date): Promise<any>;
  getUnpaidSummary(): Promise<any[]>;
  getProductProfit(dateFrom: Date, dateTo: Date): Promise<any[]>;
  getStockSummary(): Promise<any[]>;
  getCustomerLedger(customerId: number): Promise<any[]>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  // Products
  async getAllProducts(): Promise<Product[]> {
    return await db.select().from(products).where(isNull(products.deletedAt)).orderBy(products.name);
  }

  async getProduct(id: number): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(and(eq(products.id, id), isNull(products.deletedAt)));
    return product || undefined;
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const [created] = await db.insert(products).values(product).returning();
    return created;
  }

  async updateProduct(id: number, product: Partial<InsertProduct>): Promise<Product | undefined> {
    const [updated] = await db
      .update(products)
      .set({ ...product, updatedAt: new Date() })
      .where(and(eq(products.id, id), isNull(products.deletedAt)))
      .returning();
    return updated || undefined;
  }

  async deleteProduct(id: number): Promise<void> {
    await db.update(products).set({ deletedAt: new Date() }).where(eq(products.id, id));
  }

  async updateProductStock(id: number, stockQty: string): Promise<void> {
    await db.update(products).set({ stockQty, updatedAt: new Date() }).where(eq(products.id, id));
  }

  // Inventory Lots
  async getAllInventoryLots(): Promise<(InventoryLot & { productName: string })[]> {
    const lots = await db
      .select({
        id: inventoryLots.id,
        productId: inventoryLots.productId,
        quantity: inventoryLots.quantity,
        originalQuantity: inventoryLots.originalQuantity,
        unitCost: inventoryLots.unitCost,
        receivedAt: inventoryLots.receivedAt,
        status: inventoryLots.status,
        createdAt: inventoryLots.createdAt,
        productName: products.name,
      })
      .from(inventoryLots)
      .innerJoin(products, eq(inventoryLots.productId, products.id))
      .orderBy(desc(inventoryLots.receivedAt));
    return lots;
  }

  async getOpenLotsForProduct(productId: number): Promise<InventoryLot[]> {
    return await db
      .select()
      .from(inventoryLots)
      .where(and(eq(inventoryLots.productId, productId), eq(inventoryLots.status, "open")))
      .orderBy(asc(inventoryLots.receivedAt)); // FIFO: oldest first
  }

  async createInventoryLot(lot: InsertInventoryLot): Promise<InventoryLot> {
    const [created] = await db.insert(inventoryLots).values(lot).returning();
    return created;
  }

  async updateLotQuantity(id: number, quantity: string): Promise<void> {
    await db.update(inventoryLots).set({ quantity }).where(eq(inventoryLots.id, id));
  }

  async updateLotStatus(id: number, status: "open" | "exhausted"): Promise<void> {
    await db.update(inventoryLots).set({ status }).where(eq(inventoryLots.id, id));
  }

  // Inventory Transactions
  async createInventoryTransaction(transaction: InsertInventoryTransaction): Promise<void> {
    await db.insert(inventoryTransactions).values(transaction);
  }

  // Customers
  async getAllCustomers(): Promise<Customer[]> {
    return await db.select().from(customers).where(isNull(customers.deletedAt)).orderBy(customers.name);
  }

  async getCustomer(id: number): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(and(eq(customers.id, id), isNull(customers.deletedAt)));
    return customer || undefined;
  }

  async createCustomer(customer: InsertCustomer): Promise<Customer> {
    const [created] = await db.insert(customers).values(customer).returning();
    return created;
  }

  async updateCustomer(id: number, customer: Partial<InsertCustomer>): Promise<Customer | undefined> {
    const [updated] = await db
      .update(customers)
      .set({ ...customer, updatedAt: new Date() })
      .where(and(eq(customers.id, id), isNull(customers.deletedAt)))
      .returning();
    return updated || undefined;
  }

  async deleteCustomer(id: number): Promise<void> {
    await db.update(customers).set({ deletedAt: new Date() }).where(eq(customers.id, id));
  }

  async updateCustomerBalance(id: number, balance: string): Promise<void> {
    await db.update(customers).set({ balance, updatedAt: new Date() }).where(eq(customers.id, id));
  }

  // Invoices
  async getAllInvoices(): Promise<Invoice[]> {
    return await db.select().from(invoices).orderBy(desc(invoices.date));
  }

  async getInvoice(id: number): Promise<Invoice | undefined> {
    const [invoice] = await db.select().from(invoices).where(eq(invoices.id, id));
    return invoice || undefined;
  }

  async createInvoice(invoice: InsertInvoice): Promise<Invoice> {
    const [created] = await db.insert(invoices).values(invoice).returning();
    return created;
  }

  async deleteInvoice(id: number): Promise<void> {
    await db.delete(invoices).where(eq(invoices.id, id));
  }

  async generateInvoiceNumber(): Promise<string> {
    const result = await db.select({ count: sql<number>`count(*)::int` }).from(invoices);
    const count = result[0]?.count || 0;
    return `INV-${String(count + 1).padStart(6, "0")}`;
  }

  // Invoice Items
  async createInvoiceItem(item: InsertInvoiceItem): Promise<void> {
    await db.insert(invoiceItems).values(item);
  }

  async getInvoiceItems(invoiceId: number): Promise<any[]> {
    return await db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, invoiceId));
  }

  // Credit Notes
  async getAllCreditNotes(): Promise<(CreditNote & { invoiceNumber: string })[]> {
    const notes = await db
      .select({
        id: creditNotes.id,
        creditNoteNumber: creditNotes.creditNoteNumber,
        invoiceId: creditNotes.invoiceId,
        date: creditNotes.date,
        amount: creditNotes.amount,
        reason: creditNotes.reason,
        createdBy: creditNotes.createdBy,
        createdAt: creditNotes.createdAt,
        invoiceNumber: invoices.invoiceNumber,
      })
      .from(creditNotes)
      .innerJoin(invoices, eq(creditNotes.invoiceId, invoices.id))
      .orderBy(desc(creditNotes.date));
    return notes;
  }

  async createCreditNote(note: InsertCreditNote): Promise<CreditNote> {
    const [created] = await db.insert(creditNotes).values(note).returning();
    return created;
  }

  async generateCreditNoteNumber(): Promise<string> {
    const result = await db.select({ count: sql<number>`count(*)::int` }).from(creditNotes);
    const count = result[0]?.count || 0;
    return `CN-${String(count + 1).padStart(6, "0")}`;
  }

  // Expenses
  async getAllExpenses(): Promise<Expense[]> {
    return await db.select().from(expenses).orderBy(desc(expenses.date));
  }

  async createExpense(expense: InsertExpense): Promise<Expense> {
    const [created] = await db.insert(expenses).values(expense).returning();
    return created;
  }

  // Audit Logs
  async createAuditLog(log: InsertAuditLog): Promise<void> {
    await db.insert(auditLogs).values(log);
  }

  // Dashboard & Reports
  async getDashboardStats(): Promise<any> {
    const [totalSales] = await db
      .select({ total: sql<string>`COALESCE(SUM(total), 0)` })
      .from(invoices);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [todayRevenue] = await db
      .select({ total: sql<string>`COALESCE(SUM(total), 0)` })
      .from(invoices)
      .where(gte(invoices.date, today));

    const [pendingCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(invoices)
      .where(eq(invoices.paymentStatus, "unpaid"));

    const [unpaidAmount] = await db
      .select({ total: sql<string>`COALESCE(SUM(total), 0)` })
      .from(invoices)
      .where(eq(invoices.paymentStatus, "unpaid"));

    const lowStockProducts = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(products)
      .where(and(isNull(products.deletedAt), sql`CAST(stock_qty AS DECIMAL) < 10`));

    return {
      totalSales: totalSales.total,
      todayRevenue: todayRevenue.total,
      pendingInvoices: pendingCount.count,
      unpaidAmount: unpaidAmount.total,
      lowStockCount: lowStockProducts[0].count,
    };
  }

  async getRecentInvoices(limit: number): Promise<any[]> {
    return await db.select().from(invoices).orderBy(desc(invoices.date)).limit(limit);
  }

  async getLowStockProducts(threshold: number): Promise<Product[]> {
    return await db
      .select()
      .from(products)
      .where(and(isNull(products.deletedAt), sql`CAST(stock_qty AS DECIMAL) < ${threshold}`))
      .orderBy(products.stockQty);
  }

  async getSalesSummary(dateFrom: Date, dateTo: Date): Promise<any> {
    const [result] = await db
      .select({
        totalRevenue: sql<string>`COALESCE(SUM(total), 0)`,
        totalCogs: sql<string>`COALESCE(SUM(cogs), 0)`,
        totalProfit: sql<string>`COALESCE(SUM(total - cogs - discount), 0)`,
        invoiceCount: sql<number>`count(*)::int`,
      })
      .from(invoices)
      .where(and(gte(invoices.date, dateFrom), lte(invoices.date, dateTo)));

    return result;
  }

  async getUnpaidSummary(): Promise<any[]> {
    return await db
      .select({
        customerId: invoices.customerId,
        customerName: invoices.customerName,
        totalUnpaid: sql<string>`SUM(total)`,
        invoiceCount: sql<number>`count(*)::int`,
      })
      .from(invoices)
      .where(eq(invoices.paymentStatus, "unpaid"))
      .groupBy(invoices.customerId, invoices.customerName);
  }

  async getProductProfit(dateFrom: Date, dateTo: Date): Promise<any[]> {
    return await db
      .select({
        productId: invoiceItems.productId,
        productName: invoiceItems.productName,
        sku: invoiceItems.sku,
        totalRevenue: sql<string>`SUM(${invoiceItems.subtotal})`,
        totalCogs: sql<string>`SUM(${invoiceItems.cogs})`,
        totalProfit: sql<string>`SUM(${invoiceItems.subtotal} - ${invoiceItems.cogs})`,
        quantitySold: sql<string>`SUM(${invoiceItems.quantity})`,
      })
      .from(invoiceItems)
      .innerJoin(invoices, eq(invoiceItems.invoiceId, invoices.id))
      .where(and(gte(invoices.date, dateFrom), lte(invoices.date, dateTo)))
      .groupBy(invoiceItems.productId, invoiceItems.productName, invoiceItems.sku);
  }

  async getStockSummary(): Promise<any[]> {
    return await db
      .select({
        productId: inventoryLots.productId,
        productName: products.name,
        sku: products.sku,
        stockQty: sql<string>`SUM(${inventoryLots.quantity})`,
        totalCost: sql<string>`SUM(${inventoryLots.quantity} * ${inventoryLots.unitCost})`,
      })
      .from(inventoryLots)
      .innerJoin(products, eq(inventoryLots.productId, products.id))
      .where(eq(inventoryLots.status, "open"))
      .groupBy(inventoryLots.productId, products.name, products.sku);
  }

  async getCustomerLedger(customerId: number): Promise<any[]> {
    return await db
      .select()
      .from(invoices)
      .where(eq(invoices.customerId, customerId))
      .orderBy(desc(invoices.date));
  }
}

export const storage = new DatabaseStorage();
