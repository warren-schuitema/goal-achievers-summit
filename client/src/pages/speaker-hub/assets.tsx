import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Download, Image as ImageIcon, FileImage } from "lucide-react";

import logoLight from "@assets/Goal_Achievers_Summit_2025_-_Light_1768761045509.png";
import logoMiniDark from "@assets/Goal_Achievers_Summit_Mini_-_Dark_1768761045508.png";
import logoMiniLight from "@assets/Goal_Achievers_Summit_Mini_-_Light_1768761045508.png";
import twitterCover from "@assets/Twitter_Cover_Image_1768681700821.png";
import facebookCover from "@assets/Facebook_Cover_Image_1768681700820.png";
import linkedinPersonalCover from "@assets/LinkedIn_Personal_Profile_Cover_Image_1768681700820.png";
import linkedinCompanyCover from "@assets/LinkedIn_Company_Cover_Image_1768681700820.png";

interface AssetsProps {
  profile: {
    user: {
      id: string;
      firstName: string;
      lastName: string;
    };
  };
}

interface Asset {
  id: string;
  name: string;
  description?: string;
  fileUrl: string;
  fileType?: string;
  category?: string;
}

export default function AssetsPage({ profile }: AssetsProps) {
  const { data: assets, isLoading } = useQuery<Asset[]>({
    queryKey: ['/api/assets'],
  });

  if (isLoading) {
    return (
      <div className="p-6 md:p-8">
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-gold-dark" />
        </div>
      </div>
    );
  }

  const summitGraphics = assets?.filter(a => a.category === 'summit') || [];
  const speakerGraphics = assets?.filter(a => a.category === 'speaker') || [];

  const logoAssets = [
    { id: 'logo-1', name: 'Goal Achievers Summit 2026 - Light', description: 'Official light version logo for use on dark backgrounds', fileUrl: logoLight, fileType: 'image/png' },
    { id: 'logo-2', name: 'Goal Achievers Summit Mini - Dark', description: 'Compact dark version logo for smaller placements', fileUrl: logoMiniDark, fileType: 'image/png' },
    { id: 'logo-3', name: 'Goal Achievers Summit Mini - Light', description: 'Compact light version logo for smaller placements', fileUrl: logoMiniLight, fileType: 'image/png' },
  ];

  const socialMediaAssets = [
    { id: 'social-1', name: 'X (Twitter) Cover', description: 'Header image for your X (Twitter) profile', fileUrl: twitterCover, fileType: 'image/png' },
    { id: 'social-2', name: 'Facebook Cover', description: 'Cover photo for your Facebook page', fileUrl: facebookCover, fileType: 'image/png' },
    { id: 'social-3', name: 'LinkedIn Personal Cover', description: 'Background image for your personal LinkedIn profile', fileUrl: linkedinPersonalCover, fileType: 'image/png' },
    { id: 'social-4', name: 'LinkedIn Company Cover', description: 'Background image for your company LinkedIn page', fileUrl: linkedinCompanyCover, fileType: 'image/png' },
  ];

  const placeholderSummitAssets = summitGraphics.length > 0 ? summitGraphics : [...logoAssets, ...socialMediaAssets];

  const placeholderSpeakerAssets = [
    { id: 's1', name: `${profile.user.firstName} ${profile.user.lastName} - Facebook Post`, description: 'Personalized speaker promotional graphic for Facebook', fileUrl: '#', fileType: 'image/png' },
    { id: 's2', name: `${profile.user.firstName} ${profile.user.lastName} - LinkedIn Post`, description: 'Personalized speaker promotional graphic for LinkedIn', fileUrl: '#', fileType: 'image/png' },
    { id: 's3', name: `${profile.user.firstName} ${profile.user.lastName} - Instagram Post`, description: 'Personalized speaker promotional graphic for Instagram', fileUrl: '#', fileType: 'image/png' },
    { id: 's4', name: `${profile.user.firstName} ${profile.user.lastName} - Thread Post`, description: 'Personalized speaker promotional graphic for Threads', fileUrl: '#', fileType: 'image/png' },
  ];

  const displaySummitAssets = placeholderSummitAssets;
  const displaySpeakerAssets = speakerGraphics.length > 0 ? speakerGraphics : placeholderSpeakerAssets;

  const handleDownload = (fileUrl: string, fileName: string) => {
    const extension = fileUrl.split('.').pop()?.toLowerCase() || 'png';
    const link = document.createElement('a');
    link.href = fileUrl;
    link.download = fileName.replace(/\s+/g, '_') + '.' + extension;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold font-display">Goal Achievers Summit 2026 Graphics</h1>
        <p className="text-muted-foreground mt-1">
          Use these graphics when building your own marketing materials for the Goal Achievers Summit 2026.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {displaySummitAssets.map((asset) => (
          <Card key={asset.id} className="overflow-hidden">
            <div className="aspect-video bg-gold/10 flex items-center justify-center">
              {asset.fileUrl && asset.fileUrl !== '#' ? (
                <img src={asset.fileUrl} alt={asset.name} className="object-cover w-full h-full" />
              ) : (
                <FileImage className="h-12 w-12 text-gold-dark opacity-50" />
              )}
            </div>
            <div className="p-4">
              <h3 className="font-semibold text-sm mb-1">{asset.name}</h3>
              <p className="text-xs text-muted-foreground mb-4">{asset.description}</p>
              <Button 
                className="w-full bg-gold-dark hover:bg-gold-dark/90 text-white"
                disabled={asset.fileUrl === '#'}
                onClick={() => handleDownload(asset.fileUrl, asset.name)}
                data-testid={`button-download-${asset.id}`}
              >
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <div>
        <h2 className="text-xl md:text-2xl font-bold font-display mb-2">Speaker Graphics</h2>
        <p className="text-muted-foreground mb-6">
          Use these graphics when building your own marketing materials for the Goal Achievers Summit 2026.
        </p>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {displaySpeakerAssets.map((asset) => (
            <Card key={asset.id} className="overflow-hidden">
              <div className="aspect-square bg-gradient-to-br from-gold to-gold-dark flex items-center justify-center text-white p-4">
                <div className="text-center">
                  <p className="text-xs uppercase tracking-wide">Goal Achievers Summit Speaker</p>
                  <p className="text-lg font-bold mt-2">{profile.user.firstName} {profile.user.lastName}</p>
                </div>
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-sm mb-1">{asset.name}</h3>
                <p className="text-xs text-muted-foreground mb-4">{asset.description}</p>
                <Button 
                  className="w-full bg-gold-dark hover:bg-gold-dark/90 text-white"
                  disabled={asset.fileUrl === '#'}
                  onClick={() => handleDownload(asset.fileUrl, asset.name)}
                  data-testid={`button-download-speaker-${asset.id}`}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {assets && assets.length === 0 && (
        <Card className="p-8 text-center">
          <ImageIcon className="h-16 w-16 text-gold-dark mx-auto mb-4 opacity-50" />
          <h2 className="text-xl font-semibold mb-2">Assets Coming Soon</h2>
          <p className="text-muted-foreground max-w-md mx-auto">
            Personalized promotional graphics will be available here once they are created for you.
          </p>
        </Card>
      )}
    </div>
  );
}
