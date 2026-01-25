import { useState, useRef, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Search, 
  FolderOpen,
  Upload,
  Image,
  Video,
  FileText,
  File,
  Plus,
  ExternalLink,
  Download,
  Trash2,
  Loader2
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { format } from "date-fns";

interface AssetData {
  id: string;
  name: string;
  description: string | null;
  fileUrl: string;
  fileType: string | null;
  category: string | null;
  accessRoles: string | null;
  eventId: string | null;
  createdAt: string;
}

const categoryIcons: Record<string, typeof File> = {
  logo: Image,
  video: Video,
  document: FileText,
  image: Image,
};

const categories = [
  { value: "logo", label: "Logos" },
  { value: "image", label: "Images" },
  { value: "video", label: "Videos" },
  { value: "document", label: "Documents" },
  { value: "other", label: "Other" },
];

export default function AdminAssetsPage() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [deleteAssetId, setDeleteAssetId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  
  const [assetName, setAssetName] = useState("");
  const [assetDescription, setAssetDescription] = useState("");
  const [assetCategory, setAssetCategory] = useState<string>("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: assets, isLoading } = useQuery<AssetData[]>({
    queryKey: ['/api/admin/assets'],
  });

  const [loadingAssetId, setLoadingAssetId] = useState<string | null>(null);

  const deleteAssetMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest('DELETE', `/api/admin/assets/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/assets'] });
      toast({
        title: "Asset Deleted",
        description: "The asset has been removed successfully.",
      });
      setDeleteAssetId(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleViewAsset = useCallback(async (assetId: string) => {
    setLoadingAssetId(assetId);
    try {
      const res = await apiRequest('GET', `/api/admin/assets/${assetId}/download-url`);
      const data = await res.json();
      if (data.downloadUrl) {
        window.open(data.downloadUrl, '_blank');
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to open file. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoadingAssetId(null);
    }
  }, [toast]);

  const handleDownloadAsset = useCallback(async (assetId: string, assetName: string) => {
    setLoadingAssetId(assetId);
    try {
      const res = await apiRequest('GET', `/api/admin/assets/${assetId}/download-url`);
      const data = await res.json();
      if (data.downloadUrl) {
        // Create a temporary link and trigger download
        const link = document.createElement('a');
        link.href = data.downloadUrl;
        link.download = assetName;
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to download file. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoadingAssetId(null);
    }
  }, [toast]);

  const handleUpload = async () => {
    if (!selectedFile || !assetName) {
      toast({
        title: "Missing Information",
        description: "Please provide a name and select a file.",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);

    try {
      const uploadUrlRes = await apiRequest('POST', '/api/admin/assets/upload-url', {
        name: assetName,
        size: selectedFile.size,
        contentType: selectedFile.type,
        category: assetCategory,
        description: assetDescription,
      });
      const { uploadURL, objectPath } = await uploadUrlRes.json();

      await fetch(uploadURL, {
        method: 'PUT',
        body: selectedFile,
        headers: {
          'Content-Type': selectedFile.type,
        },
      });

      const fileUrl = `/objects/uploads/${objectPath.split('/').pop()}`;
      
      await apiRequest('POST', '/api/admin/assets', {
        name: assetName,
        description: assetDescription || null,
        fileUrl,
        fileType: selectedFile.type,
        category: assetCategory || null,
      });

      queryClient.invalidateQueries({ queryKey: ['/api/admin/assets'] });

      toast({
        title: "Asset Uploaded",
        description: "Your file has been uploaded successfully.",
      });

      setShowUploadDialog(false);
      setAssetName("");
      setAssetDescription("");
      setAssetCategory("");
      setSelectedFile(null);
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Upload Failed",
        description: "Failed to upload the file. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      if (!assetName) {
        setAssetName(file.name.replace(/\.[^/.]+$/, ""));
      }
    }
  };

  const filteredAssets = assets?.filter(asset => {
    const matchesSearch = 
      asset.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (asset.description?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);
    
    const matchesCategory = categoryFilter === "all" || asset.category === categoryFilter;
    
    return matchesSearch && matchesCategory;
  }) || [];

  const categoryCounts = assets?.reduce((acc, asset) => {
    const cat = asset.category || 'other';
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {} as Record<string, number>) || {};

  if (isLoading) {
    return (
      <div className="p-6 md:p-8 space-y-8">
        <div className="space-y-2">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-5 w-96" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold font-display">Asset Management</h1>
          <p className="text-muted-foreground">
            Upload and manage logos, videos, and promotional content for media use.
          </p>
        </div>
        <Button onClick={() => setShowUploadDialog(true)} data-testid="button-upload-asset">
          <Plus className="h-4 w-4 mr-2" />
          Upload Asset
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card 
          className={`p-4 cursor-pointer hover-elevate ${categoryFilter === 'all' ? 'ring-2 ring-primary' : ''}`}
          onClick={() => setCategoryFilter('all')}
          data-testid="filter-all-assets"
        >
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <FolderOpen className="h-4 w-4" />
            All Assets
          </div>
          <p className="text-2xl font-bold">{assets?.length || 0}</p>
        </Card>
        {categories.map(cat => {
          const CatIcon = categoryIcons[cat.value] || File;
          return (
            <Card 
              key={cat.value}
              className={`p-4 cursor-pointer hover-elevate ${categoryFilter === cat.value ? 'ring-2 ring-primary' : ''}`}
              onClick={() => setCategoryFilter(categoryFilter === cat.value ? 'all' : cat.value)}
              data-testid={`filter-${cat.value}-assets`}
            >
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                <CatIcon className="h-4 w-4" />
                {cat.label}
              </div>
              <p className="text-2xl font-bold">{categoryCounts[cat.value] || 0}</p>
            </Card>
          );
        })}
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search assets..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
          data-testid="input-search-assets"
        />
      </div>

      {filteredAssets.length === 0 ? (
        <Card className="p-12 text-center">
          <FolderOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="font-semibold text-lg mb-2">No Assets Found</h3>
          <p className="text-muted-foreground mb-4">
            {assets?.length === 0 
              ? "Upload your first asset to get started."
              : "No assets match your search criteria."}
          </p>
          {assets?.length === 0 && (
            <Button onClick={() => setShowUploadDialog(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Upload Asset
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAssets.map((asset) => {
            const AssetIcon = categoryIcons[asset.category || 'other'] || File;
            return (
              <Card key={asset.id} className="p-4" data-testid={`asset-card-${asset.id}`}>
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-lg bg-muted">
                    <AssetIcon className="h-6 w-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium truncate">{asset.name}</h3>
                    {asset.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                        {asset.description}
                      </p>
                    )}
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant="outline" className="text-xs">
                        {asset.category || 'other'}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(asset.createdAt), "MMM d, yyyy")}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-4">
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="flex-1"
                    onClick={() => handleViewAsset(asset.id)}
                    disabled={loadingAssetId === asset.id}
                    data-testid={`button-view-asset-${asset.id}`}
                  >
                    {loadingAssetId === asset.id ? (
                      <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                    ) : (
                      <ExternalLink className="h-4 w-4 mr-1" />
                    )}
                    View
                  </Button>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="flex-1"
                    onClick={() => handleDownloadAsset(asset.id, asset.name)}
                    disabled={loadingAssetId === asset.id}
                    data-testid={`button-download-asset-${asset.id}`}
                  >
                    {loadingAssetId === asset.id ? (
                      <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4 mr-1" />
                    )}
                    Download
                  </Button>
                  <Button 
                    size="icon" 
                    variant="ghost" 
                    onClick={() => setDeleteAssetId(asset.id)}
                    data-testid={`button-delete-asset-${asset.id}`}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload New Asset</DialogTitle>
            <DialogDescription>
              Upload logos, images, videos, or documents for media use.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Asset Name</Label>
              <Input 
                placeholder="Enter asset name" 
                value={assetName}
                onChange={(e) => setAssetName(e.target.value)}
                data-testid="input-asset-name" 
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea 
                placeholder="Describe this asset..." 
                value={assetDescription}
                onChange={(e) => setAssetDescription(e.target.value)}
                data-testid="input-asset-description" 
              />
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={assetCategory} onValueChange={setAssetCategory}>
                <SelectTrigger data-testid="select-asset-category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map(cat => (
                    <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>File</Label>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                className="hidden"
                data-testid="input-file"
              />
              <div 
                className="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer hover-elevate"
                onClick={() => fileInputRef.current?.click()}
              >
                {selectedFile ? (
                  <div>
                    <File className="h-8 w-8 mx-auto mb-2 text-primary" />
                    <p className="text-sm font-medium">{selectedFile.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                ) : (
                  <>
                    <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Click to select a file
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowUploadDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleUpload} 
              disabled={isUploading || !selectedFile || !assetName}
              data-testid="button-confirm-upload"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteAssetId} onOpenChange={() => setDeleteAssetId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Asset</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this asset? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteAssetId && deleteAssetMutation.mutate(deleteAssetId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteAssetMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
