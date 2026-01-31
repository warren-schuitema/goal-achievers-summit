import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Loader2, Upload, Globe, Facebook, Instagram, Linkedin, Twitter, Youtube, Check, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface BrandingProps {
  profile: {
    user: {
      id: string;
      email: string;
      firstName: string;
      lastName: string;
      role: string;
      company?: string;
    };
  };
}

interface PartnerBranding {
  id: string;
  userId: string;
  logoUrl: string | null;
  websiteUrl: string | null;
  facebookUrl: string | null;
  instagramUrl: string | null;
  linkedinUrl: string | null;
  twitterUrl: string | null;
  youtubeUrl: string | null;
  displayOnWebsite: boolean;
  approvedForDisplay: boolean;
}

export default function BrandingPage({ profile }: BrandingProps) {
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);

  const { data: branding, isLoading } = useQuery<PartnerBranding>({
    queryKey: ['/api/partner/branding'],
  });

  const [formData, setFormData] = useState({
    websiteUrl: "",
    facebookUrl: "",
    instagramUrl: "",
    linkedinUrl: "",
    twitterUrl: "",
    youtubeUrl: "",
    displayOnWebsite: true,
  });

  const updateBrandingMutation = useMutation({
    mutationFn: async (data: Partial<PartnerBranding>) => {
      const response = await apiRequest("PATCH", "/api/partner/branding", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/partner/branding'] });
      toast({
        title: "Branding updated",
        description: "Your branding information has been saved.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update branding",
        variant: "destructive",
      });
    },
  });

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: "Please upload an image file (PNG, JPG, etc.)",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please upload an image smaller than 5MB",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);
    try {
      // Step 1: Get signed upload URL and object path from backend
      const response = await apiRequest("POST", "/api/partner/logo-upload-url", {
        filename: file.name,
        contentType: file.type,
      });
      const { uploadUrl, objectPath } = await response.json();

      // Step 2: Upload the file to the signed URL
      const uploadResponse = await fetch(uploadUrl, {
        method: "PUT",
        body: file,
        headers: {
          "Content-Type": file.type,
        },
      });
      
      if (!uploadResponse.ok) {
        throw new Error("Failed to upload file to storage");
      }

      // Step 3: Confirm upload and set ACL to public
      const confirmResponse = await apiRequest("POST", "/api/partner/confirm-logo-upload", {
        objectPath,
      });
      const { logoUrl } = await confirmResponse.json();
      
      // Step 4: Save the logo URL to branding
      await updateBrandingMutation.mutateAsync({ logoUrl });
      
      toast({
        title: "Logo uploaded",
        description: "Your company logo has been uploaded successfully.",
      });
    } catch (error: any) {
      toast({
        title: "Upload failed",
        description: error.message || "Failed to upload logo",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSaveLinks = () => {
    updateBrandingMutation.mutate({
      websiteUrl: formData.websiteUrl || branding?.websiteUrl || null,
      facebookUrl: formData.facebookUrl || branding?.facebookUrl || null,
      instagramUrl: formData.instagramUrl || branding?.instagramUrl || null,
      linkedinUrl: formData.linkedinUrl || branding?.linkedinUrl || null,
      twitterUrl: formData.twitterUrl || branding?.twitterUrl || null,
      youtubeUrl: formData.youtubeUrl || branding?.youtubeUrl || null,
      displayOnWebsite: formData.displayOnWebsite,
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-gold-dark" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Logo & Branding</h1>
        <p className="text-muted-foreground mt-1">
          Upload your company logo and add links to be featured on our website.
        </p>
      </div>

      <Card className="p-6">
        <h2 className="text-lg font-semibold mb-4">Company Logo</h2>
        <div className="flex items-start gap-6">
          <div className="w-32 h-32 border-2 border-dashed rounded-lg flex items-center justify-center bg-muted/50">
            {branding?.logoUrl ? (
              <img 
                src={branding.logoUrl} 
                alt="Company logo" 
                className="max-w-full max-h-full object-contain rounded"
                data-testid="img-logo-preview"
              />
            ) : (
              <div className="text-center text-muted-foreground">
                <Upload className="h-8 w-8 mx-auto mb-2" />
                <span className="text-xs">No logo</span>
              </div>
            )}
          </div>
          <div className="flex-1">
            <p className="text-sm text-muted-foreground mb-4">
              Upload a high-quality logo in PNG or JPG format. Recommended size: 400x400 pixels or larger.
              Your logo will be displayed in the Event Partners section on our website.
            </p>
            <div className="flex items-center gap-4">
              <Label htmlFor="logo-upload" className="cursor-pointer">
                <Button asChild disabled={uploading}>
                  <span data-testid="button-upload-logo">
                    {uploading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="mr-2 h-4 w-4" />
                        {branding?.logoUrl ? "Replace Logo" : "Upload Logo"}
                      </>
                    )}
                  </span>
                </Button>
                <input
                  id="logo-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleLogoUpload}
                  disabled={uploading}
                  data-testid="input-logo-upload"
                />
              </Label>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-lg font-semibold mb-4">Website & Social Links</h2>
        <p className="text-sm text-muted-foreground mb-6">
          Add links to your website and social media profiles. These will be displayed alongside your logo.
        </p>
        
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="website" className="flex items-center gap-2">
              <Globe className="h-4 w-4" /> Website
            </Label>
            <Input
              id="website"
              placeholder="https://yourcompany.com"
              defaultValue={branding?.websiteUrl || ""}
              onChange={(e) => setFormData(prev => ({ ...prev, websiteUrl: e.target.value }))}
              data-testid="input-website"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="facebook" className="flex items-center gap-2">
              <Facebook className="h-4 w-4" /> Facebook
            </Label>
            <Input
              id="facebook"
              placeholder="https://facebook.com/yourcompany"
              defaultValue={branding?.facebookUrl || ""}
              onChange={(e) => setFormData(prev => ({ ...prev, facebookUrl: e.target.value }))}
              data-testid="input-facebook"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="instagram" className="flex items-center gap-2">
              <Instagram className="h-4 w-4" /> Instagram
            </Label>
            <Input
              id="instagram"
              placeholder="https://instagram.com/yourcompany"
              defaultValue={branding?.instagramUrl || ""}
              onChange={(e) => setFormData(prev => ({ ...prev, instagramUrl: e.target.value }))}
              data-testid="input-instagram"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="linkedin" className="flex items-center gap-2">
              <Linkedin className="h-4 w-4" /> LinkedIn
            </Label>
            <Input
              id="linkedin"
              placeholder="https://linkedin.com/company/yourcompany"
              defaultValue={branding?.linkedinUrl || ""}
              onChange={(e) => setFormData(prev => ({ ...prev, linkedinUrl: e.target.value }))}
              data-testid="input-linkedin"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="twitter" className="flex items-center gap-2">
              <Twitter className="h-4 w-4" /> X (Twitter)
            </Label>
            <Input
              id="twitter"
              placeholder="https://x.com/yourcompany"
              defaultValue={branding?.twitterUrl || ""}
              onChange={(e) => setFormData(prev => ({ ...prev, twitterUrl: e.target.value }))}
              data-testid="input-twitter"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="youtube" className="flex items-center gap-2">
              <Youtube className="h-4 w-4" /> YouTube
            </Label>
            <Input
              id="youtube"
              placeholder="https://youtube.com/@yourcompany"
              defaultValue={branding?.youtubeUrl || ""}
              onChange={(e) => setFormData(prev => ({ ...prev, youtubeUrl: e.target.value }))}
              data-testid="input-youtube"
            />
          </div>
        </div>
        
        <div className="mt-6 pt-6 border-t">
          <Button 
            onClick={handleSaveLinks}
            disabled={updateBrandingMutation.isPending}
            data-testid="button-save-links"
          >
            {updateBrandingMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Check className="mr-2 h-4 w-4" />
                Save Links
              </>
            )}
          </Button>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-lg font-semibold mb-4">Display Settings</h2>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="display-toggle">Display on Website</Label>
              <p className="text-sm text-muted-foreground">
                Show your logo and links in our Event Partners section
              </p>
            </div>
            <Switch
              id="display-toggle"
              checked={formData.displayOnWebsite}
              onCheckedChange={(checked) => {
                setFormData(prev => ({ ...prev, displayOnWebsite: checked }));
                updateBrandingMutation.mutate({ displayOnWebsite: checked });
              }}
              data-testid="switch-display-website"
            />
          </div>

          <div className="flex items-center justify-between pt-4 border-t">
            <div>
              <Label>Approval Status</Label>
              <p className="text-sm text-muted-foreground">
                Your branding must be approved before appearing on the website
              </p>
            </div>
            {branding?.approvedForDisplay ? (
              <Badge className="bg-green-600" data-testid="badge-approval-status">
                <Check className="mr-1 h-3 w-3" /> Approved
              </Badge>
            ) : (
              <Badge variant="outline" data-testid="badge-approval-status">
                <X className="mr-1 h-3 w-3" /> Pending Review
              </Badge>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
