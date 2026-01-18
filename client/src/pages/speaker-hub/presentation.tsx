import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Upload, FileText, Video, Image as ImageIcon, File } from "lucide-react";

interface PresentationProps {
  profile: {
    user: {
      id: string;
      firstName: string;
      lastName: string;
    };
    speakerProfile?: {
      id: string;
      presentationTitle?: string;
      presentationDescription?: string;
      presentationFile?: string;
    };
  };
}

export default function PresentationPage({ profile }: PresentationProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const hasPresentation = !!profile.speakerProfile?.presentationFile;

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold font-display">Your Presentation</h1>
        <p className="text-muted-foreground mt-1">
          Instructions on how to submit your presentation will be coming soon.
        </p>
      </div>

      <Card className="p-8 text-center">
        <FileText className="h-16 w-16 text-gold-dark mx-auto mb-4 opacity-50" />
        <h2 className="text-xl font-semibold mb-2">Upload Your Materials</h2>
        <p className="text-muted-foreground max-w-md mx-auto mb-6">
          This section will allow you to upload your slides, sizzle reels, images, and other 
          presentation materials for the Goal Achievers Summit.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-2xl mx-auto mb-8">
          <Card className="p-4 opacity-60">
            <FileText className="h-8 w-8 text-gold-dark mx-auto mb-2" />
            <p className="text-sm font-medium">Slides</p>
            <p className="text-xs text-muted-foreground">PowerPoint, Keynote, PDF</p>
          </Card>
          <Card className="p-4 opacity-60">
            <Video className="h-8 w-8 text-gold-dark mx-auto mb-2" />
            <p className="text-sm font-medium">Sizzle Reels</p>
            <p className="text-xs text-muted-foreground">MP4, MOV, WebM</p>
          </Card>
          <Card className="p-4 opacity-60">
            <ImageIcon className="h-8 w-8 text-gold-dark mx-auto mb-2" />
            <p className="text-sm font-medium">Images</p>
            <p className="text-xs text-muted-foreground">PNG, JPG, WebP</p>
          </Card>
        </div>

        <Button disabled className="bg-gold-dark text-white opacity-50">
          <Upload className="h-4 w-4 mr-2" />
          Coming Soon
        </Button>
      </Card>

      {profile.speakerProfile?.presentationTitle && (
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4">Current Presentation Info</h2>
          <div className="space-y-4">
            <div>
              <Label className="text-muted-foreground">Presentation Title</Label>
              <p className="font-medium">{profile.speakerProfile.presentationTitle}</p>
            </div>
            {profile.speakerProfile.presentationDescription && (
              <div>
                <Label className="text-muted-foreground">Description</Label>
                <p>{profile.speakerProfile.presentationDescription}</p>
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
