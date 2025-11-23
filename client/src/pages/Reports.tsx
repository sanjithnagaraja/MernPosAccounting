import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FileDown, BarChart3 } from "lucide-react";
import type { Customer, Product } from "@shared/schema";

interface SalesSummary {
  totalRevenue: string;
  totalCogs: string;
  totalProfit: string;
  invoiceCount: number;
}

interface UnpaidSummary {
  customerId: number;
  customerName: string;
  totalUnpaid: string;
  invoiceCount: number;
}

interface ProductProfit {
  productId: number;
  productName: string;
  sku: string;
  totalRevenue: string;
  totalCogs: string;
  totalProfit: string;
  quantitySold: string;
}

interface StockSummary {
  productId: number;
  productName: string;
  sku: string;
  stockQty: string;
  totalCost: string;
}

export default function Reports() {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<string | null>(null);

  const { data: customers } = useQuery<Customer[]>({
    queryKey: ["/api/customers"],
  });

  const { data: products } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const { data: salesSummary, isLoading: salesLoading } = useQuery<SalesSummary>({
    queryKey: ["/api/reports/sales", dateFrom, dateTo],
    enabled: !!dateFrom && !!dateTo,
  });

  const { data: unpaidSummary, isLoading: unpaidLoading } = useQuery<UnpaidSummary[]>({
    queryKey: ["/api/reports/unpaid"],
  });

  const { data: productProfit, isLoading: profitLoading } = useQuery<ProductProfit[]>({
    queryKey: ["/api/reports/product-profit", dateFrom, dateTo],
    enabled: !!dateFrom && !!dateTo,
  });

  const { data: stockSummary, isLoading: stockLoading } = useQuery<StockSummary[]>({
    queryKey: ["/api/reports/stock"],
  });

  const { data: customerLedger, isLoading: ledgerLoading } = useQuery<any[]>({
    queryKey: ["/api/reports/customer-ledger/" + selectedCustomer, selectedCustomer],
    enabled: !!selectedCustomer,
  });

  const formatCurrency = (value: string) => {
    return `$${parseFloat(value).toFixed(2)}`;
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Reports</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Comprehensive business analytics and insights
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-medium">Date Range Filter</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="dateFrom">From Date</Label>
              <Input
                id="dateFrom"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                data-testid="input-date-from"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dateTo">To Date</Label>
              <Input
                id="dateTo"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                data-testid="input-date-to"
              />
            </div>
            <div className="flex items-end">
              <Button variant="outline" className="w-full" data-testid="button-export">
                <FileDown className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="sales" className="space-y-4">
        <TabsList>
          <TabsTrigger value="sales" data-testid="tab-sales">Sales Summary</TabsTrigger>
          <TabsTrigger value="unpaid" data-testid="tab-unpaid">Unpaid Sales</TabsTrigger>
          <TabsTrigger value="profit" data-testid="tab-profit">Product Profit</TabsTrigger>
          <TabsTrigger value="stock" data-testid="tab-stock">Stock Summary</TabsTrigger>
          <TabsTrigger value="ledger" data-testid="tab-ledger">Customer Ledger</TabsTrigger>
        </TabsList>

        <TabsContent value="sales">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-medium">Sales Summary</CardTitle>
            </CardHeader>
            <CardContent>
              {!dateFrom || !dateTo ? (
                <div className="text-center py-8 text-muted-foreground">
                  <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-20" />
                  <p>Please select a date range</p>
                </div>
              ) : salesLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                </div>
              ) : salesSummary ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-mono font-medium">
                          {formatCurrency(salesSummary.totalRevenue)}
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total COGS</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-mono font-medium">
                          {formatCurrency(salesSummary.totalCogs)}
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total Profit</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-mono font-medium text-green-600">
                          {formatCurrency(salesSummary.totalProfit)}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Total Invoices: {salesSummary.invoiceCount}
                    </p>
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="unpaid">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-medium">Unpaid Sales Summary</CardTitle>
            </CardHeader>
            <CardContent>
              {unpaidLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                </div>
              ) : unpaidSummary && unpaidSummary.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Customer</TableHead>
                      <TableHead className="text-right">Invoice Count</TableHead>
                      <TableHead className="text-right">Total Unpaid</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {unpaidSummary.map((item) => (
                      <TableRow key={item.customerId}>
                        <TableCell className="font-medium">{item.customerName}</TableCell>
                        <TableCell className="text-right">{item.invoiceCount}</TableCell>
                        <TableCell className="text-right font-mono">
                          {formatCurrency(item.totalUnpaid)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p>No unpaid invoices</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="profit">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-medium">Product Profit (FIFO)</CardTitle>
            </CardHeader>
            <CardContent>
              {!dateFrom || !dateTo ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p>Please select a date range</p>
                </div>
              ) : profitLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                </div>
              ) : productProfit && productProfit.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>SKU</TableHead>
                      <TableHead className="text-right">Qty Sold</TableHead>
                      <TableHead className="text-right">Revenue</TableHead>
                      <TableHead className="text-right">COGS</TableHead>
                      <TableHead className="text-right">Profit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {productProfit.map((item) => (
                      <TableRow key={item.productId}>
                        <TableCell className="font-medium">{item.productName}</TableCell>
                        <TableCell className="font-mono text-sm">{item.sku}</TableCell>
                        <TableCell className="text-right font-mono">
                          {parseFloat(item.quantitySold).toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right font-mono">
                          {formatCurrency(item.totalRevenue)}
                        </TableCell>
                        <TableCell className="text-right font-mono">
                          {formatCurrency(item.totalCogs)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-green-600">
                          {formatCurrency(item.totalProfit)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p>No sales data for this period</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="stock">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-medium">Stock Remaining Summary</CardTitle>
            </CardHeader>
            <CardContent>
              {stockLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                </div>
              ) : stockSummary && stockSummary.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>SKU</TableHead>
                      <TableHead className="text-right">Stock Qty</TableHead>
                      <TableHead className="text-right">Total Cost</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stockSummary.map((item) => (
                      <TableRow key={item.productId}>
                        <TableCell className="font-medium">{item.productName}</TableCell>
                        <TableCell className="font-mono text-sm">{item.sku}</TableCell>
                        <TableCell className="text-right font-mono">
                          {parseFloat(item.stockQty).toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right font-mono">
                          {formatCurrency(item.totalCost)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p>No stock data available</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ledger">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-medium">Customer Ledger</CardTitle>
                <div className="w-64">
                  <Select
                    value={selectedCustomer || ""}
                    onValueChange={(value) => setSelectedCustomer(value)}
                  >
                    <SelectTrigger data-testid="select-customer">
                      <SelectValue placeholder="Select customer" />
                    </SelectTrigger>
                    <SelectContent>
                      {customers?.map((customer) => (
                        <SelectItem key={customer.id} value={customer.id.toString()}>
                          {customer.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {!selectedCustomer ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p>Please select a customer</p>
                </div>
              ) : ledgerLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                </div>
              ) : customerLedger && customerLedger.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Invoice #</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customerLedger.map((item: any) => (
                      <TableRow key={item.id}>
                        <TableCell>{formatDate(item.date)}</TableCell>
                        <TableCell className="font-mono text-sm">{item.invoiceNumber}</TableCell>
                        <TableCell className="text-right font-mono">
                          {formatCurrency(item.total)}
                        </TableCell>
                        <TableCell className="capitalize">{item.paymentStatus}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p>No transactions for this customer</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
