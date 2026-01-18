import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Save, User, Briefcase, Globe, Camera, Upload } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { apiRequest } from "@/lib/queryClient";
import { useUpload } from "@/hooks/use-upload";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

const profileSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  title: z.string().optional(),
  company: z.string().optional(),
  phone: z.string().optional(),
  bio: z.string().optional(),
  website: z.string().url().optional().or(z.literal("")),
  linkedIn: z.string().optional(),
  twitter: z.string().optional(),
  facebook: z.string().optional(),
  instagram: z.string().optional(),
  presentationTitle: z.string().optional(),
  speakingTopics: z.string().optional(),
});

type ProfileFormData = z.infer<typeof profileSchema>;

interface RegistrationProps {
  profile: {
    user: {
      id: string;
      email: string;
      firstName: string;
      lastName: string;
      phone?: string;
      company?: string;
      title?: string;
      bio?: string;
      headshotUrl?: string;
    };
    speakerProfile?: {
      id: string;
      speakerCode: string;
      presentationTitle?: string;
      socialLinks?: string;
      speakingTopics?: string;
    };
  };
}

export default function RegistrationPage({ profile }: RegistrationProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [headshotUrl, setHeadshotUrl] = useState(profile.user.headshotUrl);
  
  const { uploadFile, isUploading: isUploadingPhoto, error: uploadError } = useUpload({
    onSuccess: async (response) => {
      try {
        await apiRequest("POST", "/api/speaker/headshot", { objectPath: response.objectPath });
        setHeadshotUrl(response.objectPath);
        queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
        toast({
          title: "Photo Uploaded",
          description: "Your headshot has been updated successfully.",
        });
      } catch (err) {
        toast({
          title: "Error",
          description: "Failed to save headshot. Please try again.",
          variant: "destructive",
        });
      }
    },
    onError: (error) => {
      toast({
        title: "Upload Failed",
        description: error.message || "Failed to upload photo. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handlePhotoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File",
        description: "Please select an image file.",
        variant: "destructive",
      });
      return;
    }
    
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Please select an image under 5MB.",
        variant: "destructive",
      });
      return;
    }
    
    await uploadFile(file);
  };

  const parseSocialLinks = (socialLinksStr?: string) => {
    if (!socialLinksStr) return {};
    try {
      return JSON.parse(socialLinksStr);
    } catch {
      return {};
    }
  };

  const socialLinks = parseSocialLinks(profile.speakerProfile?.socialLinks);

  const form = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: profile.user.firstName || "",
      lastName: profile.user.lastName || "",
      title: profile.user.title || "",
      company: profile.user.company || "",
      phone: profile.user.phone || "",
      bio: profile.user.bio || "",
      website: socialLinks.website || "",
      linkedIn: socialLinks.linkedIn || "",
      twitter: socialLinks.twitter || "",
      facebook: socialLinks.facebook || "",
      instagram: socialLinks.instagram || "",
      presentationTitle: profile.speakerProfile?.presentationTitle || "",
      speakingTopics: profile.speakerProfile?.speakingTopics || "",
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: ProfileFormData) => {
      const response = await apiRequest("PATCH", "/api/speaker/profile", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
      toast({
        title: "Profile Updated",
        description: "Your speaker profile has been saved successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ProfileFormData) => {
    updateProfileMutation.mutate(data);
  };

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold font-display">Speaker Registration</h1>
        <p className="text-muted-foreground mt-1">Update your profile information for the Goal Achievers Summit.</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Card className="p-6">
            <div className="flex items-center gap-4 mb-6">
              <User className="h-5 w-5 text-gold-dark" />
              <h2 className="text-lg font-semibold">Personal Information</h2>
            </div>
            
            <div className="flex flex-col md:flex-row gap-8">
              <div className="flex flex-col items-center gap-4">
                <Avatar className="h-32 w-32 border-4 border-gold/20">
                  <AvatarImage src={headshotUrl} alt="Profile" />
                  <AvatarFallback className="bg-gold/10 text-gold-dark text-2xl">
                    {profile.user.firstName[0]}{profile.user.lastName[0]}
                  </AvatarFallback>
                </Avatar>
                <label htmlFor="headshot-upload">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    type="button" 
                    disabled={isUploadingPhoto}
                    onClick={() => document.getElementById('headshot-upload')?.click()}
                    data-testid="button-change-photo"
                  >
                    {isUploadingPhoto ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4 mr-2" />
                    )}
                    {isUploadingPhoto ? "Uploading..." : "Upload Photo"}
                  </Button>
                </label>
                <input
                  id="headshot-upload"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                  data-testid="input-headshot-upload"
                />
                <p className="text-xs text-muted-foreground text-center">JPG, PNG or GIF. Max 5MB.</p>
              </div>
              
              <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>First Name</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-first-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Last Name</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-last-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Job/Speaker Title</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g., AI Consultant & App Innovator" data-testid="input-title" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="company"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Your company name" data-testid="input-company" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel>Phone Number</FormLabel>
                      <FormControl>
                        <Input {...field} type="tel" placeholder="(555) 555-5555" data-testid="input-phone" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center gap-4 mb-6">
              <Briefcase className="h-5 w-5 text-gold-dark" />
              <h2 className="text-lg font-semibold">Speaker Details</h2>
            </div>
            
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="presentationTitle"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Presentation Title</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Your presentation title for the summit" data-testid="input-presentation-title" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="bio"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Speaker Bio</FormLabel>
                    <FormControl>
                      <Textarea 
                        {...field} 
                        placeholder="Tell attendees about yourself, your expertise, and what they can learn from you..."
                        className="min-h-[150px]"
                        data-testid="input-bio"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="speakingTopics"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Speaking Topics</FormLabel>
                    <FormControl>
                      <Textarea 
                        {...field} 
                        placeholder="List your areas of expertise and speaking topics..."
                        className="min-h-[100px]"
                        data-testid="input-speaking-topics"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center gap-4 mb-6">
              <Globe className="h-5 w-5 text-gold-dark" />
              <h2 className="text-lg font-semibold">Social Media & Website</h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="website"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Website</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="https://yourwebsite.com" data-testid="input-website" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="linkedIn"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>LinkedIn Profile</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="https://linkedin.com/in/yourprofile" data-testid="input-linkedin" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="twitter"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>X (Twitter)</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="@yourhandle" data-testid="input-twitter" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="facebook"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Facebook</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="https://facebook.com/yourpage" data-testid="input-facebook" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="instagram"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Instagram</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="@yourhandle" data-testid="input-instagram" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </Card>

          <div className="flex justify-end">
            <Button 
              type="submit" 
              className="bg-gold-dark hover:bg-gold-dark/90 text-white"
              disabled={updateProfileMutation.isPending}
              data-testid="button-save-profile"
            >
              {updateProfileMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Save Profile
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
