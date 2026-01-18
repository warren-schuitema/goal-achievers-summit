import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useUpload } from "@/hooks/use-upload";
import { apiRequest } from "@/lib/queryClient";
import { Loader2, Upload, FileText, Video, Image as ImageIcon, Trash2, Download, File, CheckCircle } from "lucide-react";

interface UploadedFile {
  id: string;
  name: string;
  type: string;
  objectPath: string;
  uploadedAt: string;
}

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
  
  const parseFiles = (): UploadedFile[] => {
    try {
      if (!profile.speakerProfile?.presentationFile) return [];
      return JSON.parse(profile.speakerProfile.presentationFile);
    } catch {
      return [];
    }
  };
  
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>(parseFiles);
  
  const { uploadFile, isUploading, progress } = useUpload({
    onSuccess: async (response) => {
      const fileName = response.metadata.name;
      const newFile: UploadedFile = {
        id: crypto.randomUUID(),
        name: fileName,
        type: response.metadata.contentType,
        objectPath: response.objectPath,
        uploadedAt: new Date().toISOString(),
      };
      
      const updatedFiles = [...uploadedFiles, newFile];
      
      try {
        await apiRequest("POST", "/api/speaker/presentation", { 
          files: JSON.stringify(updatedFiles) 
        });
        setUploadedFiles(updatedFiles);
        queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
        toast({
          title: "File Uploaded",
          description: `${fileName} has been uploaded successfully.`,
        });
      } catch (err) {
        toast({
          title: "Error",
          description: "Failed to save file. Please try again.",
          variant: "destructive",
        });
      }
    },
    onError: (error) => {
      toast({
        title: "Upload Failed",
        description: error.message || "Failed to upload file. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    const maxSize = 50 * 1024 * 1024;
    if (file.size > maxSize) {
      toast({
        title: "File Too Large",
        description: "Please select a file under 50MB.",
        variant: "destructive",
      });
      return;
    }
    
    await uploadFile(file);
    event.target.value = '';
  };

  const handleDeleteFile = async (fileId: string) => {
    const updatedFiles = uploadedFiles.filter(f => f.id !== fileId);
    
    try {
      await apiRequest("POST", "/api/speaker/presentation", { 
        files: JSON.stringify(updatedFiles) 
      });
      setUploadedFiles(updatedFiles);
      queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
      toast({
        title: "File Deleted",
        description: "The file has been removed.",
      });
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to delete file. Please try again.",
        variant: "destructive",
      });
    }
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return <ImageIcon className="h-8 w-8 text-gold-dark" />;
    if (type.startsWith('video/')) return <Video className="h-8 w-8 text-gold-dark" />;
    return <FileText className="h-8 w-8 text-gold-dark" />;
  };

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold font-display">Your Presentation</h1>
        <p className="text-muted-foreground mt-1">
          Upload your slides, sizzle reels, images, and other presentation materials for the Goal Achievers Summit.
        </p>
      </div>

      <Card className="p-6">
        <h2 className="text-lg font-semibold mb-4">Upload Materials</h2>
        <p className="text-muted-foreground mb-6">
          Upload your presentation files here. We accept slides (PowerPoint, Keynote, PDF), 
          sizzle reels (MP4, MOV), and images (PNG, JPG). Maximum file size is 50MB.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card className="p-4 border-dashed">
            <FileText className="h-8 w-8 text-gold-dark mx-auto mb-2" />
            <p className="text-sm font-medium text-center">Slides</p>
            <p className="text-xs text-muted-foreground text-center">PowerPoint, Keynote, PDF</p>
          </Card>
          <Card className="p-4 border-dashed">
            <Video className="h-8 w-8 text-gold-dark mx-auto mb-2" />
            <p className="text-sm font-medium text-center">Sizzle Reels</p>
            <p className="text-xs text-muted-foreground text-center">MP4, MOV, WebM</p>
          </Card>
          <Card className="p-4 border-dashed">
            <ImageIcon className="h-8 w-8 text-gold-dark mx-auto mb-2" />
            <p className="text-sm font-medium text-center">Images</p>
            <p className="text-xs text-muted-foreground text-center">PNG, JPG, WebP</p>
          </Card>
        </div>

        <div className="flex justify-center">
          <label htmlFor="presentation-upload">
            <Button 
              type="button"
              disabled={isUploading}
              onClick={() => document.getElementById('presentation-upload')?.click()}
              className="bg-gold-dark hover:bg-gold-dark/90 text-white"
              data-testid="button-upload-presentation"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Uploading... {Math.round(progress)}%
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload File
                </>
              )}
            </Button>
          </label>
          <input
            id="presentation-upload"
            type="file"
            accept=".ppt,.pptx,.key,.pdf,.mp4,.mov,.webm,.png,.jpg,.jpeg,.webp"
            onChange={handleFileUpload}
            className="hidden"
            data-testid="input-presentation-upload"
          />
        </div>
      </Card>

      {uploadedFiles.length > 0 && (
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4">Uploaded Files</h2>
          <div className="space-y-3">
            {uploadedFiles.map((file) => (
              <div 
                key={file.id}
                className="flex items-center justify-between p-4 border rounded-lg hover-elevate"
              >
                <div className="flex items-center gap-4">
                  {getFileIcon(file.type)}
                  <div>
                    <p className="font-medium">{file.name}</p>
                    <p className="text-sm text-muted-foreground">
                      Uploaded {new Date(file.uploadedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDeleteFile(file.id)}
                    data-testid={`button-delete-file-${file.id}`}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {profile.speakerProfile?.presentationTitle && (
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4">Presentation Info</h2>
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
