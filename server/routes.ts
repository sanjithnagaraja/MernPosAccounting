import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { db } from "./db";
import bcrypt from "bcrypt";
import session from "express-session";
import { products, inventoryLots } from "@shared/schema";
import { eq, sql } from "drizzle-orm";

declare module "express-session" {
  interface SessionData {
    userId: number;
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Session configuration
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "pos-secret-key-change-in-production",
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: process.env.NODE_ENV === "production",
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
      },
    })
  );

  // Seed default users on startup
  await seedUsers();

  // Authentication middleware
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    next();
  };

  const requireAdmin = async (req: any, res: any, next: any) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const user = await storage.getUser(req.session.userId);
    if (!user || user.role !== "admin") {
      return res.status(403).json({ message: "Forbidden: Admin access required" });
    }
    next();
  };

  // ==================== Authentication ====================
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      const user = await storage.getUserByUsername(username);

      if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      req.session.userId = user.id;
      res.json({ user: { id: user.id, username: user.username, role: user.role } });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => {
      res.json({ message: "Logged out" });
    });
  });

  app.get("/api/auth/me", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json({ user: { id: user.id, username: user.username, role: user.role } });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== Products ====================
  app.get("/api/products", requireAuth, async (req, res) => {
    try {
      const productList = await storage.getAllProducts();
      res.json(productList);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/products/:id", requireAuth, async (req, res) => {
    try {
      const product = await storage.getProduct(parseInt(req.params.id));
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/products", requireAuth, async (req, res) => {
    try {
      const product = await storage.createProduct(req.body);
      await storage.createAuditLog({
        userId: req.session.userId!,
        action: "create_product",
        entityType: "product",
        entityId: product.id,
        details: { product },
      });
      res.json(product);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/products/:id", requireAuth, async (req, res) => {
    try {
      const product = await storage.updateProduct(parseInt(req.params.id), req.body);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      await storage.createAuditLog({
        userId: req.session.userId!,
        action: "update_product",
        entityType: "product",
        entityId: product.id,
        details: { updates: req.body },
      });
      res.json(product);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/products/:id", requireAdmin, async (req, res) => {
    try {
      await storage.deleteProduct(parseInt(req.params.id));
      await storage.createAuditLog({
        userId: req.session.userId!,
        action: "delete_product",
        entityType: "product",
        entityId: parseInt(req.params.id),
        details: {},
      });
      res.json({ message: "Product deleted" });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== Inventory Lots ====================
  app.get("/api/inventory/lots", requireAuth, async (req, res) => {
    try {
      const lots = await storage.getAllInventoryLots();
      res.json(lots);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/inventory/lots", requireAuth, async (req, res) => {
    try {
      const lot = await storage.createInventoryLot(req.body);

      // Update product stock quantity
      const product = await storage.getProduct(lot.productId);
      if (product) {
        const newStock = (parseFloat(product.stockQty) + parseFloat(lot.quantity)).toFixed(2);
        await storage.updateProductStock(lot.productId, newStock);
      }

      // Create inventory transaction
      await storage.createInventoryTransaction({
        productId: lot.productId,
        lotId: lot.id,
        change: lot.quantity,
        type: "purchase",
        refId: null,
        unitCost: lot.unitCost,
        createdBy: req.session.userId!,
      });

      res.json(lot);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== Invoices ====================
  app.get("/api/invoices", requireAuth, async (req, res) => {
    try {
      const invoiceList = await storage.getAllInvoices();
      res.json(invoiceList);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/invoices/:id", requireAuth, async (req, res) => {
    try {
      const invoice = await storage.getInvoice(parseInt(req.params.id));
      if (!invoice) {
        return res.status(404).json({ message: "Invoice not found" });
      }
      const items = await storage.getInvoiceItems(invoice.id);
      res.json({ ...invoice, items });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/invoices", requireAuth, async (req, res) => {
    try {
      const { items, ...invoiceData } = req.body;

      // Start PostgreSQL transaction
      await db.transaction(async (tx) => {
        // Generate invoice number
        const invoiceNumber = await storage.generateInvoiceNumber();

        // Calculate totals
        let totalCogs = 0;
        const processedItems = [];

        // Process each item with FIFO
        for (const item of items) {
          const product = await storage.getProduct(item.productId);
          if (!product) {
            throw new Error(`Product ${item.productId} not found`);
          }

          const quantityNeeded = parseFloat(item.quantity);
          let remainingQty = quantityNeeded;
          let itemCogs = 0;

          // Get open lots for this product (FIFO order)
          const openLots = await storage.getOpenLotsForProduct(item.productId);

          // Consume from lots (FIFO)
          for (const lot of openLots) {
            if (remainingQty <= 0) break;

            const lotQty = parseFloat(lot.quantity);
            const consumeQty = Math.min(lotQty, remainingQty);
            const consumeCost = consumeQty * parseFloat(lot.unitCost);

            itemCogs += consumeCost;
            remainingQty -= consumeQty;

            const newLotQty = (lotQty - consumeQty).toFixed(2);
            await storage.updateLotQuantity(lot.id, newLotQty);

            if (parseFloat(newLotQty) === 0) {
              await storage.updateLotStatus(lot.id, "exhausted");
            }

            // Record transaction
            await storage.createInventoryTransaction({
              productId: item.productId,
              lotId: lot.id,
              change: (-consumeQty).toFixed(2),
              type: "sale",
              refId: invoiceNumber,
              unitCost: lot.unitCost,
              createdBy: req.session.userId!,
            });
          }

          // Check if we have enough stock
          if (remainingQty > 0) {
            throw new Error(`Insufficient stock for product: ${product.name}. Short by ${remainingQty.toFixed(2)} units`);
          }

          // Update product stock
          const newStock = (parseFloat(product.stockQty) - quantityNeeded).toFixed(2);
          await storage.updateProductStock(product.id, newStock);

          totalCogs += itemCogs;
          const unitCost = itemCogs / quantityNeeded;

          processedItems.push({
            productId: item.productId,
            productName: product.name,
            sku: product.sku,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            unitCost: unitCost.toFixed(2),
            subtotal: (parseFloat(item.quantity) * parseFloat(item.unitPrice)).toFixed(2),
            cogs: itemCogs.toFixed(2),
          });
        }

        // Create invoice
        const invoice = await storage.createInvoice({
          ...invoiceData,
          invoiceNumber,
          cogs: totalCogs.toFixed(2),
        });

        // Create invoice items
        for (const item of processedItems) {
          await storage.createInvoiceItem({
            invoiceId: invoice.id,
            ...item,
          });
        }

        // Update customer balance if credit sale
        if (invoiceData.paymentType === "credit" && invoiceData.customerId) {
          const customer = await storage.getCustomer(invoiceData.customerId);
          if (customer) {
            const newBalance = (parseFloat(customer.balance) + parseFloat(invoiceData.total)).toFixed(2);
            await storage.updateCustomerBalance(invoiceData.customerId, newBalance);
          }
        }

        // Audit log
        await storage.createAuditLog({
          userId: req.session.userId!,
          action: "create_invoice",
          entityType: "invoice",
          entityId: invoice.id,
          details: { invoice, items: processedItems },
        });

        res.json(invoice);
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/invoices/:id", requireAdmin, async (req, res) => {
    try {
      await storage.deleteInvoice(parseInt(req.params.id));
      await storage.createAuditLog({
        userId: req.session.userId!,
        action: "delete_invoice",
        entityType: "invoice",
        entityId: parseInt(req.params.id),
        details: {},
      });
      res.json({ message: "Invoice deleted" });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== Credit Notes ====================
  app.get("/api/credit-notes", requireAuth, async (req, res) => {
    try {
      const notes = await storage.getAllCreditNotes();
      res.json(notes);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/credit-notes", requireAuth, async (req, res) => {
    try {
      await db.transaction(async (tx) => {
        const creditNoteNumber = await storage.generateCreditNoteNumber();

        // Get invoice and its items
        const invoice = await storage.getInvoice(req.body.invoiceId);
        if (!invoice) {
          throw new Error("Invoice not found");
        }

        const invoiceItems = await storage.getInvoiceItems(req.body.invoiceId);

        // Return stock proportionally to FIFO lots
        for (const item of invoiceItems) {
          const returnQty = parseFloat(item.quantity);
          const product = await storage.getProduct(item.productId);
          if (!product) continue;

          // Create a new lot for returned stock at the original cost
          const lot = await storage.createInventoryLot({
            productId: item.productId,
            quantity: returnQty.toFixed(2),
            originalQuantity: returnQty.toFixed(2),
            unitCost: item.unitCost,
            receivedAt: new Date(),
          });

          // Update product stock
          const newStock = (parseFloat(product.stockQty) + returnQty).toFixed(2);
          await storage.updateProductStock(item.productId, newStock);

          // Record transaction
          await storage.createInventoryTransaction({
            productId: item.productId,
            lotId: lot.id,
            change: returnQty.toFixed(2),
            type: "creditnote",
            refId: creditNoteNumber,
            unitCost: item.unitCost,
            createdBy: req.session.userId!,
          });
        }

        // Update customer balance if applicable
        if (invoice.customerId) {
          const customer = await storage.getCustomer(invoice.customerId);
          if (customer) {
            const newBalance = (parseFloat(customer.balance) - parseFloat(req.body.amount)).toFixed(2);
            await storage.updateCustomerBalance(invoice.customerId, newBalance);
          }
        }

        // Create credit note
        const note = await storage.createCreditNote({
          ...req.body,
          creditNoteNumber,
        });

        await storage.createAuditLog({
          userId: req.session.userId!,
          action: "create_credit_note",
          entityType: "credit_note",
          entityId: note.id,
          details: { note },
        });

        res.json(note);
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== Customers ====================
  app.get("/api/customers", requireAuth, async (req, res) => {
    try {
      const customerList = await storage.getAllCustomers();
      res.json(customerList);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/customers/:id", requireAuth, async (req, res) => {
    try {
      const customer = await storage.getCustomer(parseInt(req.params.id));
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      res.json(customer);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/customers", requireAuth, async (req, res) => {
    try {
      const customer = await storage.createCustomer(req.body);
      res.json(customer);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/customers/:id", requireAuth, async (req, res) => {
    try {
      const customer = await storage.updateCustomer(parseInt(req.params.id), req.body);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      res.json(customer);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/customers/:id", requireAuth, async (req, res) => {
    try {
      await storage.deleteCustomer(parseInt(req.params.id));
      res.json({ message: "Customer deleted" });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== Expenses ====================
  app.get("/api/expenses", requireAuth, async (req, res) => {
    try {
      const expenseList = await storage.getAllExpenses();
      res.json(expenseList);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/expenses", requireAuth, async (req, res) => {
    try {
      const expense = await storage.createExpense(req.body);
      res.json(expense);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== Dashboard ====================
  app.get("/api/dashboard/stats", requireAuth, async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/dashboard/recent-invoices", requireAuth, async (req, res) => {
    try {
      const invoices = await storage.getRecentInvoices(5);
      res.json(invoices);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/dashboard/low-stock", requireAuth, async (req, res) => {
    try {
      const products = await storage.getLowStockProducts(10);
      res.json(products);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== Reports ====================
  app.get("/api/reports/sales", requireAuth, async (req, res) => {
    try {
      const { dateFrom, dateTo } = req.query;
      if (!dateFrom || !dateTo) {
        return res.status(400).json({ message: "Date range required" });
      }
      const summary = await storage.getSalesSummary(new Date(dateFrom as string), new Date(dateTo as string));
      res.json(summary);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/reports/unpaid", requireAuth, async (req, res) => {
    try {
      const summary = await storage.getUnpaidSummary();
      res.json(summary);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/reports/product-profit", requireAuth, async (req, res) => {
    try {
      const { dateFrom, dateTo } = req.query;
      if (!dateFrom || !dateTo) {
        return res.status(400).json({ message: "Date range required" });
      }
      const profit = await storage.getProductProfit(new Date(dateFrom as string), new Date(dateTo as string));
      res.json(profit);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/reports/stock", requireAuth, async (req, res) => {
    try {
      const summary = await storage.getStockSummary();
      res.json(summary);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/reports/customer-ledger/:customerId", requireAuth, async (req, res) => {
    try {
      const ledger = await storage.getCustomerLedger(parseInt(req.params.customerId));
      res.json(ledger);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== Backup ====================
  app.post("/api/backup/create", requireAdmin, async (req, res) => {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const filename = `backup-${timestamp}.sql`;
      // In production, this would call pg_dump or similar
      res.json({ message: "Backup created", filename });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

// Seed default users
async function seedUsers() {
  try {
    const adminExists = await storage.getUserByUsername("admin");
    if (!adminExists) {
      const hashedPassword = await bcrypt.hash("admin", 10);
      await storage.createUser({
        username: "admin",
        password: hashedPassword,
        role: "admin",
      });
      console.log("✓ Default admin user created: admin/admin");
    }

    const userExists = await storage.getUserByUsername("user");
    if (!userExists) {
      const hashedPassword = await bcrypt.hash("user", 10);
      await storage.createUser({
        username: "user",
        password: hashedPassword,
        role: "cashier",
      });
      console.log("✓ Default cashier user created: user/user");
    }
  } catch (error) {
    console.error("Error seeding users:", error);
  }
}
