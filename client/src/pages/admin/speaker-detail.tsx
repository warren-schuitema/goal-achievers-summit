import { useRoute, Link, Redirect } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useState, useRef } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { PortalLayout } from "@/components/layout/portal-layout";
import { adminLinks } from "@/lib/constants";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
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
  ArrowLeft,
  Mic,
  Upload,
  File,
  Image,
  Video,
  FileText,
  Trash2,
  Download,
  Eye,
  EyeOff,
  Calendar,
  Ticket,
  Code,
  Building,
  Mail,
  User,
  Plus,
  X,
  MapPin,
  Loader2,
  Pencil,
  Camera
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { format } from "date-fns";
import { formatDateUTC } from "@/lib/utils";
import { useUpload } from "@/hooks/use-upload";

interface SpeakerDetail {
  id: string;
  userId: string;
  speakerCode: string;
  presentationTitle: string | null;
  presentationDescription: string | null;
  speakingTopics: string | null;
  socialLinks: string | null;
  isActive: boolean;
  createdAt: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    company: string | null;
    title: string | null;
    bio: string | null;
    headshotUrl: string | null;
  } | null;
  assets: Asset[];
  allocations: Allocation[];
  totalAttributions: number;
  events: EventInfo[];
}

interface Asset {
  id: string;
  name: string;
  description: string | null;
  fileUrl: string;
  fileType: string | null;
  category: string | null;
  createdAt: string;
}

interface Allocation {
  id: string;
  eventId: string;
  totalAllocation: number;
  usedAllocation: number;
}

interface EventInfo {
  id: string;
  name: string;
  city: string;
  state: string;
  startDate: string;
}

interface UserProfile {
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
  };
}

export default function SpeakerDetailPage() {
  const [, params] = useRoute("/admin/speakers/:id");
  const { toast } = useToast();
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [uploadData, setUploadData] = useState({
    name: "",
    description: "",
    category: "speaker_promo",
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [eventDialogOpen, setEventDialogOpen] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const [enablePromoCode, setEnablePromoCode] = useState(true);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editProfileData, setEditProfileData] = useState({
    firstName: "",
    lastName: "",
    title: "",
    company: "",
    phone: "",
    bio: "",
    headshotUrl: "",
    presentationTitle: "",
    speakingTopics: "",
    website: "",
    linkedIn: "",
    twitter: "",
    facebook: "",
    instagram: "",
  });
  const [speakerPreviewUrl, setSpeakerPreviewUrl] = useState<string | null>(null);
  const speakerFileInputRef = useRef<HTMLInputElement>(null);
  const { uploadFile: uploadSpeakerPhoto, isUploading: isUploadingSpeakerPhoto } = useUpload();

  const { data: profile, isLoading: profileLoading } = useQuery<UserProfile>({
    queryKey: ['/api/auth/me'],
  });

  const { data: speaker, isLoading } = useQuery<SpeakerDetail>({
    queryKey: ['/api/admin/speakers', params?.id],
    enabled: !!params?.id && !!profile?.user && profile.user.role === 'admin',
  });

  const user = profile?.user ? {
    name: `${profile.user.firstName} ${profile.user.lastName}`,
    email: profile.user.email,
    role: "Administrator",
  } : {
    name: "Loading...",
    email: "",
    role: "Administrator",
  };

  if (!profileLoading && !profile?.user) {
    return <Redirect to="/login" />;
  }
  
  if (!profileLoading && profile?.user && profile.user.role !== 'admin') {
    return <Redirect to="/" />;
  }

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      return apiRequest("PATCH", `/api/admin/speakers/${id}`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/speakers'] });
      toast({
        title: "Speaker updated",
        description: "Public visibility has been updated.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update speaker visibility.",
        variant: "destructive",
      });
    },
  });

  const deleteAssetMutation = useMutation({
    mutationFn: async (assetId: string) => {
      return apiRequest("DELETE", `/api/admin/assets/${assetId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/speakers', params?.id] });
      toast({
        title: "Asset deleted",
        description: "The asset has been removed.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete asset.",
        variant: "destructive",
      });
    },
  });

  // Fetch all events for assignment dropdown
  const { data: allEvents } = useQuery<EventInfo[]>({
    queryKey: ['/api/admin/events'],
    enabled: !!profile?.user && profile.user.role === 'admin',
  });

  const addEventMutation = useMutation({
    mutationFn: async ({ speakerId, eventId, enablePromoCode }: { speakerId: string; eventId: string; enablePromoCode: boolean }) => {
      return apiRequest("POST", `/api/admin/speakers/${speakerId}/events`, { eventId, enablePromoCode });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/speakers', params?.id] });
      setEventDialogOpen(false);
      setSelectedEventId("");
      setEnablePromoCode(true); // Reset for next assignment
      toast({
        title: "Event assigned",
        description: "Speaker has been assigned to the event.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to assign speaker to event.",
        variant: "destructive",
      });
    },
  });

  const removeEventMutation = useMutation({
    mutationFn: async ({ speakerId, eventId }: { speakerId: string; eventId: string }) => {
      return apiRequest("DELETE", `/api/admin/speakers/${speakerId}/events/${eventId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/speakers', params?.id] });
      toast({
        title: "Event removed",
        description: "Speaker has been removed from the event.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to remove speaker from event.",
        variant: "destructive",
      });
    },
  });

  const updateUserProfileMutation = useMutation({
    mutationFn: async (data: Record<string, string>) => {
      if (!speaker?.userId) throw new Error("No user ID");
      const response = await apiRequest("PATCH", `/api/admin/users/${speaker.userId}/profile`, data);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to update user profile");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/speakers', params?.id] });
    },
  });

  const updateSpeakerProfileMutation = useMutation({
    mutationFn: async (data: Record<string, any>) => {
      if (!speaker?.id) throw new Error("No speaker ID");
      const response = await apiRequest("PATCH", `/api/admin/speakers/${speaker.id}/profile`, data);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to update speaker profile");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/speakers', params?.id] });
    },
  });

  const handleSaveProfile = async () => {
    try {
      await updateUserProfileMutation.mutateAsync({
        firstName: editProfileData.firstName,
        lastName: editProfileData.lastName,
        title: editProfileData.title,
        company: editProfileData.company,
        phone: editProfileData.phone,
        bio: editProfileData.bio,
        headshotUrl: editProfileData.headshotUrl,
      });
      await updateSpeakerProfileMutation.mutateAsync({
        presentationTitle: editProfileData.presentationTitle,
        speakingTopics: editProfileData.speakingTopics,
        socialLinks: JSON.stringify({
          website: editProfileData.website,
          linkedIn: editProfileData.linkedIn,
          twitter: editProfileData.twitter,
          facebook: editProfileData.facebook,
          instagram: editProfileData.instagram,
        }),
      });
      toast({
        title: "Profile Updated",
        description: "Speaker profile has been updated successfully.",
      });
      setIsEditingProfile(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update profile",
        variant: "destructive",
      });
    }
  };

  const openEditProfileDialog = () => {
    if (!speaker) return;
    let socialLinks: any = {};
    try {
      if (speaker.socialLinks) {
        socialLinks = JSON.parse(speaker.socialLinks);
      }
    } catch {}
    setSpeakerPreviewUrl(null);
    setEditProfileData({
      firstName: speaker.user?.firstName || "",
      lastName: speaker.user?.lastName || "",
      title: speaker.user?.title || "",
      company: speaker.user?.company || "",
      phone: "",
      bio: speaker.user?.bio || "",
      headshotUrl: speaker.user?.headshotUrl || "",
      presentationTitle: speaker.presentationTitle || "",
      speakingTopics: speaker.speakingTopics || "",
      website: socialLinks.website || "",
      linkedIn: socialLinks.linkedIn || "",
      twitter: socialLinks.twitter || "",
      facebook: socialLinks.facebook || "",
      instagram: socialLinks.instagram || "",
    });
    setIsEditingProfile(true);
  };

  // Filter out events the speaker is already assigned to
  const availableEvents = allEvents?.filter(
    event => !speaker?.events?.some(e => e.id === event.id)
  ) || [];

  const handleUpload = async () => {
    if (!selectedFile || !uploadData.name) {
      toast({
        title: "Missing information",
        description: "Please select a file and provide a name.",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);
    try {
      const urlResponse = await apiRequest("POST", `/api/admin/speakers/${params?.id}/assets/upload-url`, {
        name: uploadData.name,
        size: selectedFile.size,
        contentType: selectedFile.type,
        category: uploadData.category,
        description: uploadData.description,
      });
      const { uploadURL, objectPath } = await urlResponse.json();

      await fetch(uploadURL, {
        method: "PUT",
        body: selectedFile,
        headers: {
          "Content-Type": selectedFile.type || "application/octet-stream",
        },
      });

      await apiRequest("POST", `/api/admin/speakers/${params?.id}/assets`, {
        name: uploadData.name,
        description: uploadData.description || null,
        fileUrl: objectPath,
        fileType: selectedFile.type,
        category: uploadData.category,
      });

      queryClient.invalidateQueries({ queryKey: ['/api/admin/speakers', params?.id] });
      
      toast({
        title: "Asset uploaded",
        description: "The promotional asset has been added successfully.",
      });
      
      setUploadDialogOpen(false);
      setSelectedFile(null);
      setUploadData({ name: "", description: "", category: "speaker_promo" });
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Upload failed",
        description: "There was an error uploading the asset. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const getFileIcon = (fileType: string | null) => {
    if (!fileType) return <File className="h-4 w-4" />;
    if (fileType.startsWith("image/")) return <Image className="h-4 w-4" />;
    if (fileType.startsWith("video/")) return <Video className="h-4 w-4" />;
    if (fileType.includes("pdf")) return <FileText className="h-4 w-4" />;
    return <File className="h-4 w-4" />;
  };

  if (isLoading || profileLoading) {
    return (
      <PortalLayout title="Admin Dashboard" navItems={adminLinks} user={user}>
        <div className="p-6 md:p-8 space-y-8">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </PortalLayout>
    );
  }

  if (!speaker) {
    return (
      <PortalLayout title="Admin Dashboard" navItems={adminLinks} user={user}>
        <div className="p-6 md:p-8 text-center">
          <Mic className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h2 className="text-xl font-semibold mb-2">Speaker Not Found</h2>
          <Link href="/admin/speakers">
            <Button variant="outline" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Speakers
            </Button>
          </Link>
        </div>
      </PortalLayout>
    );
  }

  const initials = speaker.user 
    ? `${speaker.user.firstName[0]}${speaker.user.lastName[0]}`.toUpperCase()
    : "SP";

  return (
    <PortalLayout title="Admin Dashboard" navItems={adminLinks} user={user}>
      <div className="p-6 md:p-8 space-y-8">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <Link href="/admin/speakers">
              <Button variant="ghost" size="icon" data-testid="button-back-speakers">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold font-display">Speaker Profile</h1>
              <p className="text-muted-foreground">
                View and manage speaker details and promotional assets
              </p>
            </div>
          </div>
          <Button onClick={openEditProfileDialog} data-testid="button-edit-speaker-profile">
            <Pencil className="h-4 w-4 mr-2" />
            Edit Profile
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center space-y-4">
                <Avatar className="h-24 w-24">
                  {speaker.user?.headshotUrl && (
                    <AvatarImage src={speaker.user.headshotUrl} alt={`${speaker.user.firstName} ${speaker.user.lastName}`} />
                  )}
                  <AvatarFallback className="text-2xl font-semibold bg-gold/10 text-gold-dark">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h2 className="text-xl font-bold">
                    {speaker.user?.firstName} {speaker.user?.lastName}
                  </h2>
                  {speaker.user?.title && (
                    <p className="text-muted-foreground">{speaker.user.title}</p>
                  )}
                  {speaker.user?.company && (
                    <p className="text-sm text-muted-foreground flex items-center justify-center gap-1 mt-1">
                      <Building className="h-3 w-3" />
                      {speaker.user.company}
                    </p>
                  )}
                </div>
                <Badge variant="outline" className="font-mono">
                  <Code className="h-3 w-3 mr-1" />
                  {speaker.speakerCode}
                </Badge>
                <div className="flex items-center gap-2 pt-4 w-full justify-center">
                  <Switch
                    checked={speaker.isActive}
                    onCheckedChange={(checked) => 
                      toggleActiveMutation.mutate({ id: speaker.id, isActive: checked })
                    }
                    disabled={toggleActiveMutation.isPending}
                    data-testid="switch-speaker-visibility"
                  />
                  <span className="text-sm">
                    {speaker.isActive ? (
                      <span className="flex items-center gap-1 text-green-600">
                        <Eye className="h-4 w-4" /> Public
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <EyeOff className="h-4 w-4" /> Hidden
                      </span>
                    )}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Contact Info</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{speaker.user?.email}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Presentation</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Title</p>
                <p className="font-medium">{speaker.presentationTitle || "Not set"}</p>
              </div>
              {speaker.presentationDescription && (
                <div>
                  <p className="text-sm text-muted-foreground">Description</p>
                  <p className="text-sm">{speaker.presentationDescription}</p>
                </div>
              )}
              {speaker.speakingTopics && (
                <div>
                  <p className="text-sm text-muted-foreground">Topics</p>
                  <p className="text-sm">{speaker.speakingTopics}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Statistics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground flex items-center gap-2">
                  <Calendar className="h-4 w-4" /> Events
                </span>
                <Badge variant="secondary">{speaker.events?.length || 0}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground flex items-center gap-2">
                  <Ticket className="h-4 w-4" /> Ticket Allocations
                </span>
                <Badge variant="secondary">
                  {speaker.allocations?.reduce((sum, a) => sum + a.usedAllocation, 0) || 0} / 
                  {speaker.allocations?.reduce((sum, a) => sum + a.totalAllocation, 0) || 0}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground flex items-center gap-2">
                  <User className="h-4 w-4" /> Attributions
                </span>
                <Badge variant="secondary">{speaker.totalAttributions || 0} tickets</Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
              <div>
                <CardTitle>Promotional Assets</CardTitle>
                <CardDescription>
                  Upload and manage promotional materials for this speaker
                </CardDescription>
              </div>
              <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2" data-testid="button-upload-speaker-asset">
                    <Upload className="h-4 w-4" />
                    Upload Asset
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Upload Promotional Asset</DialogTitle>
                    <DialogDescription>
                      Add promotional materials for {speaker.user?.firstName} {speaker.user?.lastName}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="asset-name">Asset Name</Label>
                      <Input
                        id="asset-name"
                        placeholder="e.g., Speaker Headshot"
                        value={uploadData.name}
                        onChange={(e) => setUploadData({ ...uploadData, name: e.target.value })}
                        data-testid="input-asset-name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="asset-description">Description (optional)</Label>
                      <Textarea
                        id="asset-description"
                        placeholder="Brief description of the asset..."
                        value={uploadData.description}
                        onChange={(e) => setUploadData({ ...uploadData, description: e.target.value })}
                        data-testid="input-asset-description"
                      />
                    </div>
                    <div>
                      <Label htmlFor="asset-category">Category</Label>
                      <Select
                        value={uploadData.category}
                        onValueChange={(value) => setUploadData({ ...uploadData, category: value })}
                      >
                        <SelectTrigger data-testid="select-asset-category">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="speaker_promo">Promotional Material</SelectItem>
                          <SelectItem value="headshot">Headshot</SelectItem>
                          <SelectItem value="presentation">Presentation</SelectItem>
                          <SelectItem value="bio">Bio Document</SelectItem>
                          <SelectItem value="video">Video</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="asset-file">Select File</Label>
                      <Input
                        id="asset-file"
                        type="file"
                        onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                        data-testid="input-asset-file"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setUploadDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleUpload} 
                      disabled={uploading || !selectedFile || !uploadData.name}
                      data-testid="button-confirm-upload"
                    >
                      {uploading ? "Uploading..." : "Upload"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {speaker.assets?.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Upload className="h-12 w-12 mx-auto mb-4" />
                  <p>No promotional assets uploaded yet.</p>
                  <p className="text-sm">Click "Upload Asset" to add materials.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Uploaded</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {speaker.assets?.map((asset) => (
                      <TableRow key={asset.id} data-testid={`asset-row-${asset.id}`}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getFileIcon(asset.fileType)}
                            <div>
                              <p className="font-medium">{asset.name}</p>
                              {asset.description && (
                                <p className="text-sm text-muted-foreground truncate max-w-[200px]">
                                  {asset.description}
                                </p>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">
                            {asset.category?.replace(/_/g, " ") || "General"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {format(new Date(asset.createdAt), "MMM d, yyyy")}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <a href={asset.fileUrl} target="_blank" rel="noopener noreferrer">
                              <Button variant="ghost" size="icon" data-testid={`button-download-asset-${asset.id}`}>
                                <Download className="h-4 w-4" />
                              </Button>
                            </a>
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={() => deleteAssetMutation.mutate(asset.id)}
                              disabled={deleteAssetMutation.isPending}
                              data-testid={`button-delete-asset-${asset.id}`}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
              <div>
                <CardTitle>Event Assignments</CardTitle>
                <CardDescription>
                  Manage which events this speaker will present at
                </CardDescription>
              </div>
              <Dialog open={eventDialogOpen} onOpenChange={setEventDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2" data-testid="button-add-event">
                    <Plus className="h-4 w-4" />
                    Add Event
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Assign Speaker to Event</DialogTitle>
                    <DialogDescription>
                      Select an event to assign {speaker.user?.firstName} {speaker.user?.lastName} as a speaker
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="event-select">Select Event</Label>
                      <Select
                        value={selectedEventId}
                        onValueChange={setSelectedEventId}
                      >
                        <SelectTrigger data-testid="select-event">
                          <SelectValue placeholder="Choose an event" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableEvents.length === 0 ? (
                            <SelectItem value="none" disabled>No available events</SelectItem>
                          ) : (
                            availableEvents.map((event) => (
                              <SelectItem key={event.id} value={event.id}>
                                {event.name} - {event.city}, {event.state}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-center space-x-2 pt-2">
                      <Switch
                        id="enable-promo-code"
                        checked={enablePromoCode}
                        onCheckedChange={setEnablePromoCode}
                        data-testid="switch-enable-promo-code"
                      />
                      <Label htmlFor="enable-promo-code" className="text-sm">
                        Enable free ticket promo code for this event
                      </Label>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      When enabled, a Stripe promo code will be created allowing this speaker to distribute free tickets for this specific event.
                    </p>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setEventDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button 
                      onClick={() => addEventMutation.mutate({ 
                        speakerId: speaker.id, 
                        eventId: selectedEventId,
                        enablePromoCode: enablePromoCode
                      })}
                      disabled={!selectedEventId || addEventMutation.isPending}
                      data-testid="button-confirm-add-event"
                    >
                      {addEventMutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Assigning...
                        </>
                      ) : (
                        "Assign to Event"
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {speaker.events && speaker.events.length > 0 ? (
                <div className="space-y-3">
                  {speaker.events.map((event: any) => (
                    <div 
                      key={event.id} 
                      className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                      data-testid={`event-assignment-${event.id}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg bg-gold/10 flex items-center justify-center">
                          <MapPin className="h-5 w-5 text-gold-dark" />
                        </div>
                        <div>
                          <p className="font-medium">{event.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {event.city}, {event.state} • {formatDateUTC(event.startDate, "short")}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            {event.promoCode ? (
                              <Badge variant="outline" className="text-xs">
                                <Ticket className="h-3 w-3 mr-1" />
                                {event.promoCode}
                                <span className="ml-1 text-muted-foreground">
                                  ({event.timesRedeemed || 0}/{event.maxRedemptions || 15})
                                </span>
                              </Badge>
                            ) : (
                              <Badge variant="secondary" className="text-xs">
                                No promo code
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeEventMutation.mutate({ 
                          speakerId: speaker.id, 
                          eventId: event.id 
                        })}
                        disabled={removeEventMutation.isPending}
                        data-testid={`button-remove-event-${event.id}`}
                      >
                        {removeEventMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <X className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Calendar className="h-12 w-12 mx-auto mb-4" />
                  <p>No events assigned yet.</p>
                  <p className="text-sm">Click "Add Event" to assign this speaker to events.</p>
                </div>
              )}
            </CardContent>
          </Card>

          {speaker.user?.bio && (
            <Card>
              <CardHeader>
                <CardTitle>Biography</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground whitespace-pre-wrap">{speaker.user.bio}</p>
              </CardContent>
            </Card>
          )}
          </div>
        </div>

        <Dialog open={isEditingProfile} onOpenChange={setIsEditingProfile}>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Speaker Profile</DialogTitle>
              <DialogDescription>
                Update profile information for {speaker.user?.firstName} {speaker.user?.lastName}.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-6 py-4">
              <div>
                <h3 className="text-sm font-semibold mb-3">Personal Info</h3>
                <div className="grid gap-4">
                  <div className="flex flex-col items-center gap-3">
                    <Avatar className="h-20 w-20" data-testid="avatar-edit-speaker">
                      {(speakerPreviewUrl || editProfileData.headshotUrl) && (
                        <AvatarImage
                          src={speakerPreviewUrl || editProfileData.headshotUrl}
                          alt={`${editProfileData.firstName} ${editProfileData.lastName}`}
                          data-testid="img-edit-speaker-avatar"
                        />
                      )}
                      <AvatarFallback className="text-xl font-semibold bg-gold/10 text-gold-dark">
                        {editProfileData.firstName?.[0]?.toUpperCase()}{editProfileData.lastName?.[0]?.toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <input
                      ref={speakerFileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      data-testid="input-edit-speaker-photo"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.size > 5 * 1024 * 1024) {
                          toast({
                            title: "File too large",
                            description: "Please select an image under 5MB.",
                            variant: "destructive",
                          });
                          return;
                        }
                        const result = await uploadSpeakerPhoto(file);
                        if (result) {
                          setSpeakerPreviewUrl(URL.createObjectURL(file));
                          setEditProfileData((prev) => ({ ...prev, headshotUrl: result.objectPath }));
                          toast({ title: "Photo uploaded", description: "Profile photo has been uploaded." });
                        }
                        e.target.value = "";
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => speakerFileInputRef.current?.click()}
                      disabled={isUploadingSpeakerPhoto}
                      data-testid="button-change-speaker-photo"
                    >
                      {isUploadingSpeakerPhoto ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Camera className="h-4 w-4 mr-2" />
                          Change Photo
                        </>
                      )}
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="edit-sp-firstName">First Name</Label>
                      <Input
                        id="edit-sp-firstName"
                        value={editProfileData.firstName}
                        onChange={(e) => setEditProfileData({ ...editProfileData, firstName: e.target.value })}
                        data-testid="input-edit-speaker-firstname"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="edit-sp-lastName">Last Name</Label>
                      <Input
                        id="edit-sp-lastName"
                        value={editProfileData.lastName}
                        onChange={(e) => setEditProfileData({ ...editProfileData, lastName: e.target.value })}
                        data-testid="input-edit-speaker-lastname"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="edit-sp-title">Title</Label>
                      <Input
                        id="edit-sp-title"
                        value={editProfileData.title}
                        onChange={(e) => setEditProfileData({ ...editProfileData, title: e.target.value })}
                        data-testid="input-edit-speaker-title"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="edit-sp-company">Company</Label>
                      <Input
                        id="edit-sp-company"
                        value={editProfileData.company}
                        onChange={(e) => setEditProfileData({ ...editProfileData, company: e.target.value })}
                        data-testid="input-edit-speaker-company"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-sp-phone">Phone</Label>
                    <Input
                      id="edit-sp-phone"
                      type="tel"
                      value={editProfileData.phone}
                      onChange={(e) => setEditProfileData({ ...editProfileData, phone: e.target.value })}
                      data-testid="input-edit-speaker-phone"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-sp-bio">Bio</Label>
                    <Textarea
                      id="edit-sp-bio"
                      value={editProfileData.bio}
                      onChange={(e) => setEditProfileData({ ...editProfileData, bio: e.target.value })}
                      placeholder="Brief biography..."
                      rows={3}
                      data-testid="input-edit-speaker-bio"
                    />
                  </div>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold mb-3">Speaker Info</h3>
                <div className="grid gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-sp-presentationTitle">Presentation Title</Label>
                    <Input
                      id="edit-sp-presentationTitle"
                      value={editProfileData.presentationTitle}
                      onChange={(e) => setEditProfileData({ ...editProfileData, presentationTitle: e.target.value })}
                      data-testid="input-edit-speaker-presentation-title"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-sp-speakingTopics">Speaking Topics</Label>
                    <Input
                      id="edit-sp-speakingTopics"
                      value={editProfileData.speakingTopics}
                      onChange={(e) => setEditProfileData({ ...editProfileData, speakingTopics: e.target.value })}
                      data-testid="input-edit-speaker-topics"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-sp-website">Website</Label>
                    <Input
                      id="edit-sp-website"
                      value={editProfileData.website}
                      onChange={(e) => setEditProfileData({ ...editProfileData, website: e.target.value })}
                      placeholder="https://example.com"
                      data-testid="input-edit-speaker-website"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-sp-linkedIn">LinkedIn</Label>
                    <Input
                      id="edit-sp-linkedIn"
                      value={editProfileData.linkedIn}
                      onChange={(e) => setEditProfileData({ ...editProfileData, linkedIn: e.target.value })}
                      placeholder="https://linkedin.com/in/username"
                      data-testid="input-edit-speaker-linkedin"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-sp-twitter">Twitter</Label>
                    <Input
                      id="edit-sp-twitter"
                      value={editProfileData.twitter}
                      onChange={(e) => setEditProfileData({ ...editProfileData, twitter: e.target.value })}
                      placeholder="https://twitter.com/username"
                      data-testid="input-edit-speaker-twitter"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="edit-sp-facebook">Facebook</Label>
                      <Input
                        id="edit-sp-facebook"
                        value={editProfileData.facebook}
                        onChange={(e) => setEditProfileData({ ...editProfileData, facebook: e.target.value })}
                        placeholder="https://facebook.com/username"
                        data-testid="input-edit-speaker-facebook"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="edit-sp-instagram">Instagram</Label>
                      <Input
                        id="edit-sp-instagram"
                        value={editProfileData.instagram}
                        onChange={(e) => setEditProfileData({ ...editProfileData, instagram: e.target.value })}
                        placeholder="https://instagram.com/username"
                        data-testid="input-edit-speaker-instagram"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditingProfile(false)}
                data-testid="button-cancel-edit-speaker"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSaveProfile}
                disabled={updateUserProfileMutation.isPending || updateSpeakerProfileMutation.isPending}
                data-testid="button-save-edit-speaker"
              >
                {(updateUserProfileMutation.isPending || updateSpeakerProfileMutation.isPending) ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Changes"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </PortalLayout>
  );
}
