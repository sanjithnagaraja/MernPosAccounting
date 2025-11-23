import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Database, Download, Upload } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";

export default function Settings() {
  const { toast } = useToast();
  const { user } = useAuth();

  const backupMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/backup/create", {}),
    onSuccess: (data: any) => {
      toast({
        title: "Backup created successfully",
        description: `Backup saved as: ${data.filename}`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Backup failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleBackup = () => {
    backupMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage system settings and data backups
        </p>
      </div>

      <Tabs defaultValue="backup" className="space-y-4">
        <TabsList>
          <TabsTrigger value="backup" data-testid="tab-backup">Backup & Restore</TabsTrigger>
          <TabsTrigger value="system" data-testid="tab-system">System Info</TabsTrigger>
        </TabsList>

        <TabsContent value="backup" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Database Backup</CardTitle>
              <CardDescription>
                Create and restore database backups to protect your data
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-md">
                <div>
                  <h4 className="font-medium">Create Backup</h4>
                  <p className="text-sm text-muted-foreground">
                    Generate a backup of your current database
                  </p>
                </div>
                <Button
                  onClick={handleBackup}
                  disabled={backupMutation.isPending}
                  data-testid="button-create-backup"
                >
                  <Download className="h-4 w-4 mr-2" />
                  {backupMutation.isPending ? "Creating..." : "Create Backup"}
                </Button>
              </div>

              <div className="flex items-center justify-between p-4 border rounded-md opacity-50">
                <div>
                  <h4 className="font-medium">Restore Backup</h4>
                  <p className="text-sm text-muted-foreground">
                    Restore database from a previous backup
                  </p>
                </div>
                <Button disabled data-testid="button-restore-backup">
                  <Upload className="h-4 w-4 mr-2" />
                  Restore
                </Button>
              </div>

              <div className="p-4 bg-muted rounded-md">
                <p className="text-sm text-muted-foreground">
                  <strong>Note:</strong> Backups are stored in the application's data directory.
                  For production use, ensure backups are copied to a secure external location.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="system" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>System Information</CardTitle>
              <CardDescription>
                Current system status and configuration
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between py-2 border-b">
                  <span className="text-sm font-medium">Current User:</span>
                  <span className="text-sm text-muted-foreground">{user?.username}</span>
                </div>
                <div className="flex justify-between py-2 border-b">
                  <span className="text-sm font-medium">User Role:</span>
                  <span className="text-sm text-muted-foreground capitalize">{user?.role}</span>
                </div>
                <div className="flex justify-between py-2 border-b">
                  <span className="text-sm font-medium">Database:</span>
                  <span className="text-sm text-muted-foreground">PostgreSQL</span>
                </div>
                <div className="flex justify-between py-2 border-b">
                  <span className="text-sm font-medium">FIFO Inventory:</span>
                  <span className="text-sm text-muted-foreground">Enabled</span>
                </div>
              </div>

              <div className="p-4 bg-muted rounded-md flex items-start gap-3">
                <Database className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <h4 className="font-medium text-sm mb-1">About FIFO System</h4>
                  <p className="text-sm text-muted-foreground">
                    This system uses First-In-First-Out (FIFO) inventory management to accurately
                    track costs and calculate profits. Stock is consumed from the oldest lots first,
                    ensuring accurate cost of goods sold (COGS) reporting.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
