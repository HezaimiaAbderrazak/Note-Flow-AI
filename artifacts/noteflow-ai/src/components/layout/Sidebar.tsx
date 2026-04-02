import { Link, useLocation } from "wouter";
import { 
  BookText, 
  Archive, 
  Trash2, 
  MessageSquare, 
  Settings as SettingsIcon,
  Plus,
  PenLine
} from "lucide-react";
import { 
  Sidebar as ShadcnSidebar, 
  SidebarContent, 
  SidebarFooter, 
  SidebarGroup, 
  SidebarGroupContent, 
  SidebarGroupLabel, 
  SidebarHeader, 
  SidebarMenu, 
  SidebarMenuButton, 
  SidebarMenuItem, 
  SidebarMenuBadge,
  useSidebar
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { useGetNoteStats, useCreateNote } from "@workspace/api-client-react";

export function Sidebar() {
  const [location, setLocation] = useLocation();
  const { data: stats } = useGetNoteStats();
  const createNote = useCreateNote();
  const { setOpenMobile } = useSidebar();

  const handleCreateNote = () => {
    createNote.mutate(
      { data: { title: "", content: "" } },
      {
        onSuccess: (note) => {
          setLocation(`/note/${note.id}`);
          setOpenMobile(false);
        },
      }
    );
  };

  const navItems = [
    {
      title: "Notes",
      url: "/",
      icon: BookText,
      count: stats?.total || 0,
    },
    {
      title: "Archive",
      url: "/archive",
      icon: Archive,
      count: stats?.archived || 0,
    },
    {
      title: "Trash",
      url: "/trash",
      icon: Trash2,
      count: stats?.trash || 0,
    },
  ];

  const appItems = [
    {
      title: "AI Chat",
      url: "/chat",
      icon: MessageSquare,
    },
    {
      title: "Settings",
      url: "/settings",
      icon: SettingsIcon,
    },
  ];

  return (
    <ShadcnSidebar variant="inset">
      <SidebarHeader className="p-4 flex flex-row items-center justify-between">
        <div className="flex items-center gap-2 font-semibold text-lg tracking-tight text-primary">
          <PenLine className="h-5 w-5" />
          <span>NoteFlow</span>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <div className="px-4 py-2">
          <Button 
            className="w-full justify-start gap-2 shadow-sm" 
            onClick={handleCreateNote}
            disabled={createNote.isPending}
          >
            <Plus className="h-4 w-4" />
            New Note
          </Button>
        </div>

        <SidebarGroup>
          <SidebarGroupLabel>Your Space</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton 
                    asChild 
                    isActive={location === item.url}
                    tooltip={item.title}
                  >
                    <Link href={item.url} onClick={() => setOpenMobile(false)}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                  {item.count > 0 && (
                    <SidebarMenuBadge>{item.count}</SidebarMenuBadge>
                  )}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>App</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {appItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton 
                    asChild 
                    isActive={location === item.url}
                    tooltip={item.title}
                  >
                    <Link href={item.url} onClick={() => setOpenMobile(false)}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {stats?.topTags && stats.topTags.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel>Top Tags</SidebarGroupLabel>
            <SidebarGroupContent>
              <div className="flex flex-wrap gap-2 px-2 mt-1">
                {stats.topTags.map((tag) => (
                  <div 
                    key={tag.name}
                    className="text-xs px-2 py-1 rounded-full bg-secondary text-secondary-foreground border border-border flex items-center gap-1"
                  >
                    <span 
                      className="w-2 h-2 rounded-full" 
                      style={{ backgroundColor: tag.color || "var(--primary)" }} 
                    />
                    {tag.name}
                  </div>
                ))}
              </div>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarFooter className="p-4 text-xs text-muted-foreground text-center">
        NoteFlow AI v1.0
      </SidebarFooter>
    </ShadcnSidebar>
  );
}
