import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Badge } from "@/components/ui/badge";
import { Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Product, InventoryLot, InsertInventoryLot } from "@shared/schema";
import { useAuth } from "@/lib/auth";

export default function Inventory() {
  const [isAddStockOpen, setIsAddStockOpen] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  const { data: products } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const { data: lots, isLoading } = useQuery<(InventoryLot & { productName: string })[]>({
    queryKey: ["/api/inventory/lots"],
  });

  const addStockMutation = useMutation({
    mutationFn: (data: InsertInventoryLot) => apiRequest("POST", "/api/inventory/lots", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inventory/lots"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      setIsAddStockOpen(false);
      toast({ title: "Stock added successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-semibold">Inventory Lots</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage product stock using FIFO method
          </p>
        </div>
        <Button onClick={() => setIsAddStockOpen(true)} data-testid="button-add-stock">
          <Plus className="h-4 w-4 mr-2" />
          Add Stock
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-medium">Active Inventory Lots</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            </div>
          ) : lots && lots.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Received Date</TableHead>
                  <TableHead className="text-right">Original Qty</TableHead>
                  <TableHead className="text-right">Remaining Qty</TableHead>
                  <TableHead className="text-right">Unit Cost</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lots.map((lot) => (
                  <TableRow key={lot.id}>
                    <TableCell className="font-medium">{lot.productName}</TableCell>
                    <TableCell>{formatDate(lot.receivedAt)}</TableCell>
                    <TableCell className="text-right font-mono">
                      {parseFloat(lot.originalQuantity).toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {parseFloat(lot.quantity).toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      ${parseFloat(lot.unitCost).toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={lot.status === "open" ? "default" : "secondary"}>
                        {lot.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <p>No inventory lots found</p>
            </div>
          )}
        </CardContent>
      </Card>

      <AddStockDialog
        open={isAddStockOpen}
        onOpenChange={setIsAddStockOpen}
        products={products || []}
        onSubmit={(data) => addStockMutation.mutate(data)}
        isLoading={addStockMutation.isPending}
      />
    </div>
  );
}

function AddStockDialog({
  open,
  onOpenChange,
  products,
  onSubmit,
  isLoading,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: Product[];
  onSubmit: (data: InsertInventoryLot) => void;
  isLoading: boolean;
}) {
  const [formData, setFormData] = useState<InsertInventoryLot>({
    productId: 0,
    quantity: "0",
    originalQuantity: "0",
    unitCost: "0",
    receivedAt: new Date(),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      ...formData,
      originalQuantity: formData.quantity,
    };
    onSubmit(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Stock</DialogTitle>
          <DialogDescription>
            Add new inventory lot to track stock using FIFO
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="product">Product *</Label>
            <Select
              value={formData.productId.toString()}
              onValueChange={(value) =>
                setFormData({ ...formData, productId: parseInt(value) })
              }
              required
            >
              <SelectTrigger data-testid="select-product">
                <SelectValue placeholder="Select a product" />
              </SelectTrigger>
              <SelectContent>
                {products.map((product) => (
                  <SelectItem key={product.id} value={product.id.toString()}>
                    {product.name} ({product.sku})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="quantity">Quantity *</Label>
            <Input
              id="quantity"
              type="number"
              step="0.01"
              min="0.01"
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              required
              data-testid="input-quantity"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="unitCost">Unit Cost *</Label>
            <Input
              id="unitCost"
              type="number"
              step="0.01"
              min="0"
              value={formData.unitCost}
              onChange={(e) => setFormData({ ...formData, unitCost: e.target.value })}
              required
              data-testid="input-unit-cost"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="receivedAt">Received Date *</Label>
            <Input
              id="receivedAt"
              type="date"
              value={
                formData.receivedAt instanceof Date
                  ? formData.receivedAt.toISOString().split("T")[0]
                  : formData.receivedAt
              }
              onChange={(e) => setFormData({ ...formData, receivedAt: new Date(e.target.value) })}
              required
              data-testid="input-received-date"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading} data-testid="button-save-stock">
              {isLoading ? "Adding..." : "Add Stock"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
