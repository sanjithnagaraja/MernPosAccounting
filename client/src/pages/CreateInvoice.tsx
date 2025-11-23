import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, Trash2, ShoppingCart } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Product, Customer } from "@shared/schema";
import { useAuth } from "@/lib/auth";
import { Separator } from "@/components/ui/separator";

interface CartItem {
  productId: number;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export default function CreateInvoice() {
  const [searchTerm, setSearchTerm] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerId, setCustomerId] = useState<number | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [paymentType, setPaymentType] = useState<"cash" | "cheque" | "credit">("cash");
  const [chequeNumber, setChequeNumber] = useState("");
  const [chequeDate, setChequeDate] = useState("");
  const [discount, setDiscount] = useState(0);
  const [notes, setNotes] = useState("");
  const { toast } = useToast();
  const { user } = useAuth();

  const { data: products } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const { data: customers } = useQuery<Customer[]>({
    queryKey: ["/api/customers"],
  });

  const createInvoiceMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/invoices", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Invoice created successfully" });
      resetForm();
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const resetForm = () => {
    setCart([]);
    setCustomerId(null);
    setCustomerName("");
    setPaymentType("cash");
    setChequeNumber("");
    setChequeDate("");
    setDiscount(0);
    setNotes("");
    setSearchTerm("");
  };

  const addToCart = (product: Product) => {
    const existingItem = cart.find((item) => item.productId === product.id);
    if (existingItem) {
      setCart(
        cart.map((item) =>
          item.productId === product.id
            ? {
                ...item,
                quantity: item.quantity + 1,
                subtotal: (item.quantity + 1) * item.unitPrice,
              }
            : item
        )
      );
    } else {
      const newItem: CartItem = {
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        quantity: 1,
        unitPrice: parseFloat(product.price),
        subtotal: parseFloat(product.price),
      };
      setCart([...cart, newItem]);
    }
  };

  const updateCartItemQuantity = (productId: number, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
    } else {
      setCart(
        cart.map((item) =>
          item.productId === productId
            ? { ...item, quantity, subtotal: quantity * item.unitPrice }
            : item
        )
      );
    }
  };

  const removeFromCart = (productId: number) => {
    setCart(cart.filter((item) => item.productId !== productId));
  };

  const calculateSubtotal = () => {
    return cart.reduce((sum, item) => sum + item.subtotal, 0);
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    return subtotal - discount;
  };

  const handleCreateInvoice = () => {
    if (cart.length === 0) {
      toast({ title: "Error", description: "Cart is empty", variant: "destructive" });
      return;
    }

    if (!customerName.trim()) {
      toast({ title: "Error", description: "Customer name is required", variant: "destructive" });
      return;
    }

    if (paymentType === "cheque" && (!chequeNumber || !chequeDate)) {
      toast({
        title: "Error",
        description: "Cheque number and date are required",
        variant: "destructive",
      });
      return;
    }

    const subtotal = calculateSubtotal();
    const total = calculateTotal();

    const invoiceData = {
      customerId: customerId || null,
      customerName,
      subtotal: subtotal.toFixed(2),
      discount: discount.toFixed(2),
      tax: "0",
      total: total.toFixed(2),
      paymentType,
      paymentStatus: paymentType === "credit" ? "unpaid" : "paid",
      chequeNumber: paymentType === "cheque" ? chequeNumber : null,
      chequeDate: paymentType === "cheque" ? new Date(chequeDate) : null,
      notes,
      items: cart.map((item) => ({
        productId: item.productId,
        quantity: item.quantity.toString(),
        unitPrice: item.unitPrice.toFixed(2),
      })),
      createdBy: user?.id,
    };

    createInvoiceMutation.mutate(invoiceData);
  };

  const filteredProducts = products?.filter(
    (p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Create Invoice</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Point of Sale - Create a new invoice
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-medium">Select Products</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search products..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-products"
                />
              </div>
              <div className="grid grid-cols-2 gap-4 max-h-96 overflow-y-auto">
                {filteredProducts?.map((product) => (
                  <Card
                    key={product.id}
                    className="hover-elevate cursor-pointer"
                    onClick={() => addToCart(product)}
                    data-testid={`card-product-${product.id}`}
                  >
                    <CardContent className="p-4">
                      <h4 className="font-medium text-sm mb-1">{product.name}</h4>
                      <p className="text-xs text-muted-foreground font-mono mb-2">
                        {product.sku}
                      </p>
                      <div className="flex justify-between items-center">
                        <span className="font-mono font-medium">
                          ${parseFloat(product.price).toFixed(2)}
                        </span>
                        <Badge
                          variant={
                            parseFloat(product.stockQty) < 10
                              ? "destructive"
                              : parseFloat(product.stockQty) < 50
                              ? "secondary"
                              : "default"
                          }
                        >
                          {parseFloat(product.stockQty).toFixed(0)} in stock
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="sticky top-6">
            <CardHeader>
              <CardTitle className="text-lg font-medium flex items-center gap-2">
                <ShoppingCart className="h-5 w-5" />
                Cart
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {cart.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <ShoppingCart className="h-12 w-12 mx-auto mb-4 opacity-20" />
                  <p className="text-sm">Cart is empty</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div key={item.productId} className="flex gap-3 items-start">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{item.productName}</p>
                        <p className="text-xs text-muted-foreground font-mono">{item.sku}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <Input
                            type="number"
                            min="1"
                            step="1"
                            value={item.quantity}
                            onChange={(e) =>
                              updateCartItemQuantity(item.productId, parseFloat(e.target.value) || 0)
                            }
                            className="w-20 h-8"
                            data-testid={`input-quantity-${item.productId}`}
                          />
                          <span className="text-xs text-muted-foreground">×</span>
                          <span className="text-sm font-mono">${item.unitPrice.toFixed(2)}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-mono font-medium">${item.subtotal.toFixed(2)}</p>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 mt-1"
                          onClick={() => removeFromCart(item.productId)}
                          data-testid={`button-remove-${item.productId}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <Separator />

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Subtotal:</span>
                  <span className="font-mono">${calculateSubtotal().toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span>Discount:</span>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={discount}
                    onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                    className="w-24 h-8 text-right font-mono"
                    data-testid="input-discount"
                  />
                </div>
                <Separator />
                <div className="flex justify-between text-lg font-semibold">
                  <span>Total:</span>
                  <span className="font-mono" data-testid="text-total">
                    ${calculateTotal().toFixed(2)}
                  </span>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Customer</Label>
                  <Select
                    value={customerId?.toString() || "walk-in"}
                    onValueChange={(value) => {
                      if (value === "walk-in") {
                        setCustomerId(null);
                        setCustomerName("Walk-in Customer");
                      } else {
                        const customer = customers?.find((c) => c.id === parseInt(value));
                        if (customer) {
                          setCustomerId(customer.id);
                          setCustomerName(customer.name);
                        }
                      }
                    }}
                  >
                    <SelectTrigger data-testid="select-customer">
                      <SelectValue placeholder="Select customer" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="walk-in">Walk-in Customer</SelectItem>
                      {customers?.map((customer) => (
                        <SelectItem key={customer.id} value={customer.id.toString()}>
                          {customer.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Payment Method</Label>
                  <RadioGroup
                    value={paymentType}
                    onValueChange={(value: any) => setPaymentType(value)}
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="cash" id="cash" data-testid="radio-cash" />
                      <Label htmlFor="cash" className="font-normal cursor-pointer">
                        Cash
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="cheque" id="cheque" data-testid="radio-cheque" />
                      <Label htmlFor="cheque" className="font-normal cursor-pointer">
                        Cheque
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="credit" id="credit" data-testid="radio-credit" />
                      <Label htmlFor="credit" className="font-normal cursor-pointer">
                        Credit (Unpaid)
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

                {paymentType === "cheque" && (
                  <div className="space-y-2">
                    <Label htmlFor="chequeNumber">Cheque Number</Label>
                    <Input
                      id="chequeNumber"
                      value={chequeNumber}
                      onChange={(e) => setChequeNumber(e.target.value)}
                      data-testid="input-cheque-number"
                    />
                    <Label htmlFor="chequeDate" className="mt-2">Cheque Date</Label>
                    <Input
                      id="chequeDate"
                      type="date"
                      value={chequeDate}
                      onChange={(e) => setChequeDate(e.target.value)}
                      data-testid="input-cheque-date"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="notes">Notes (Optional)</Label>
                  <Textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add any notes..."
                    data-testid="input-notes"
                  />
                </div>

                <Button
                  onClick={handleCreateInvoice}
                  disabled={createInvoiceMutation.isPending || cart.length === 0}
                  className="w-full"
                  data-testid="button-create-invoice"
                >
                  {createInvoiceMutation.isPending ? "Creating..." : "Create Invoice"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
