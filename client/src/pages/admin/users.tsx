import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  Search, 
  Users,
  Mail,
  Shield,
  Mic,
  Building,
  Store,
  Handshake,
  User
} from "lucide-react";
import { format } from "date-fns";

interface UserData {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  company: string | null;
  title: string | null;
  role: string;
  createdAt: string;
}

const roleColors: Record<string, string> = {
  admin: "bg-red-500/10 text-red-600 border-red-500/20",
  speaker: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  exhibitor: "bg-purple-500/10 text-purple-600 border-purple-500/20",
  vendor: "bg-orange-500/10 text-orange-600 border-orange-500/20",
  partner: "bg-green-500/10 text-green-600 border-green-500/20",
  attendee: "bg-gray-500/10 text-gray-600 border-gray-500/20",
};

const roleIcons: Record<string, typeof User> = {
  admin: Shield,
  speaker: Mic,
  exhibitor: Building,
  vendor: Store,
  partner: Handshake,
  attendee: User,
};

export default function AdminUsersPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");

  const { data: users, isLoading } = useQuery<UserData[]>({
    queryKey: ['/api/admin/users'],
  });

  const filteredUsers = users?.filter(user => {
    const matchesSearch = 
      user.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.company?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);
    
    const matchesRole = roleFilter === "all" || user.role === roleFilter;
    
    return matchesSearch && matchesRole;
  }) || [];

  const roleCounts = users?.reduce((acc, user) => {
    acc[user.role] = (acc[user.role] || 0) + 1;
    return acc;
  }, {} as Record<string, number>) || {};

  if (isLoading) {
    return (
      <div className="p-6 md:p-8 space-y-8">
        <div className="space-y-2">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-5 w-96" />
        </div>
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold font-display">User Management</h1>
        <p className="text-muted-foreground">
          View and manage all registered portal users.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {['admin', 'speaker', 'exhibitor', 'vendor', 'partner', 'attendee'].map(role => {
          const RoleIcon = roleIcons[role];
          return (
            <Card 
              key={role} 
              className={`p-4 cursor-pointer hover-elevate ${roleFilter === role ? 'ring-2 ring-primary' : ''}`}
              onClick={() => setRoleFilter(roleFilter === role ? 'all' : role)}
              data-testid={`filter-role-${role}`}
            >
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                <RoleIcon className="h-4 w-4" />
                <span className="capitalize">{role}s</span>
              </div>
              <p className="text-2xl font-bold">{roleCounts[role] || 0}</p>
            </Card>
          );
        })}
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search users..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
            data-testid="input-search-users"
          />
        </div>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Company</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Joined</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-4" />
                  No users found matching your criteria.
                </TableCell>
              </TableRow>
            ) : (
              filteredUsers.map((user) => (
                <TableRow key={user.id} data-testid={`user-row-${user.id}`}>
                  <TableCell>
                    <div className="font-medium">
                      {user.firstName} {user.lastName}
                    </div>
                    {user.title && (
                      <div className="text-sm text-muted-foreground">{user.title}</div>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      {user.email}
                    </div>
                  </TableCell>
                  <TableCell>{user.company || "-"}</TableCell>
                  <TableCell>
                    <Badge className={roleColors[user.role] || "bg-gray-100"}>
                      {user.role}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {format(new Date(user.createdAt), "MMM d, yyyy")}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
