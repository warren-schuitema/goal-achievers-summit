import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Download, FileImage, FileVideo, FileText, ExternalLink, Calendar } from "lucide-react";

interface MaterialsProps {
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

interface Asset {
  id: string;
  name: string;
  category: string;
  fileUrl: string;
  fileType: string;
  description?: string;
  createdAt: string;
}

const categoryLabels: Record<string, string> = {
  "social-graphics": "Social Media Graphics",
  "banners": "Event Banners",
  "logos": "Event Logos",
  "documents": "Documents & Guides",
  "videos": "Videos",
  "other": "Other Materials",
};

function getFileIcon(fileType: string) {
  if (fileType.startsWith('image/')) return FileImage;
  if (fileType.startsWith('video/')) return FileVideo;
  return FileText;
}

function formatFileSize(bytes?: number): string {
  if (!bytes) return "";
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

export default function MaterialsPage({ profile }: MaterialsProps) {
  const { data: assets, isLoading } = useQuery<Asset[]>({
    queryKey: ['/api/assets'],
  });

  const { data: events } = useQuery<any[]>({
    queryKey: ['/api/events'],
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-gold-dark" />
      </div>
    );
  }

  const groupedAssets = assets?.reduce((acc, asset) => {
    const category = asset.category || "other";
    if (!acc[category]) acc[category] = [];
    acc[category].push(asset);
    return acc;
  }, {} as Record<string, Asset[]>) || {};

  const hasAssets = Object.keys(groupedAssets).length > 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Promotional Materials</h1>
        <p className="text-muted-foreground mt-1">
          Download event banners, social graphics, and promotional materials for the summit.
        </p>
      </div>

      {!hasAssets ? (
        <Card className="p-8 text-center">
          <Download className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-lg font-semibold mb-2">No Materials Available Yet</h2>
          <p className="text-muted-foreground max-w-md mx-auto">
            Promotional materials will be added here as the event approaches. 
            Check back soon for social graphics, banners, and other assets you can use to promote the summit.
          </p>
        </Card>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedAssets).map(([category, categoryAssets]) => (
            <Card key={category} className="p-6">
              <h2 className="text-lg font-semibold mb-4">
                {categoryLabels[category] || category}
              </h2>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {categoryAssets.map((asset) => {
                  const FileIcon = getFileIcon(asset.fileType);
                  return (
                    <div 
                      key={asset.id} 
                      className="border rounded-lg p-4 hover-elevate"
                      data-testid={`card-asset-${asset.id}`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-muted">
                          <FileIcon className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium truncate" title={asset.name}>
                            {asset.name}
                          </h3>
                          {asset.description && (
                            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                              {asset.description}
                            </p>
                          )}
                          <div className="flex items-center gap-2 mt-2">
                            <Badge variant="secondary" className="text-xs">
                              {asset.fileType.split('/')[1]?.toUpperCase() || 'FILE'}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      <div className="mt-4">
                        <a href={asset.fileUrl} target="_blank" rel="noopener noreferrer">
                          <Button size="sm" className="w-full" data-testid={`button-download-${asset.id}`}>
                            <Download className="mr-2 h-4 w-4" />
                            Download
                          </Button>
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Card className="p-6 bg-gold-light/30 border-gold-dark/20">
        <h2 className="text-lg font-semibold mb-2 flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Upcoming Events
        </h2>
        <p className="text-muted-foreground mb-4">
          View the full event schedule and plan your participation.
        </p>
        <div className="flex flex-wrap gap-2">
          {events?.filter(e => e.isPublished).slice(0, 4).map(event => (
            <Badge key={event.id} variant="outline" className="py-1 px-3">
              {event.city}, {event.state}
            </Badge>
          ))}
          <a href="/events">
            <Button variant="outline" size="sm">
              View All Events
              <ExternalLink className="ml-2 h-3 w-3" />
            </Button>
          </a>
        </div>
      </Card>
    </div>
  );
}
