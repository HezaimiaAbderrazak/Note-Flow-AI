import { SidebarTrigger } from "@/components/ui/sidebar";
import { useTheme } from "@/lib/theme-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Moon, Sun, Laptop } from "lucide-react";

export default function Settings() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="flex flex-col h-full bg-background">
      <header className="flex-none flex items-center p-4 border-b border-border gap-3">
        <SidebarTrigger className="md:hidden" />
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
      </header>

      <div className="p-6 md:p-10 max-w-4xl mx-auto w-full space-y-8">
        <div>
          <h2 className="text-lg font-semibold mb-1">Appearance</h2>
          <p className="text-sm text-muted-foreground mb-4">Customize how NoteFlow looks on your device.</p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              onClick={() => setTheme("light")}
              className={`flex flex-col items-center justify-center p-6 rounded-xl border-2 transition-all ${
                theme === "light" ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/50"
              }`}
            >
              <Sun className={`h-8 w-8 mb-3 ${theme === "light" ? "text-primary" : "text-muted-foreground"}`} />
              <span className="font-medium">Light Mode</span>
            </button>
            
            <button
              onClick={() => setTheme("dark")}
              className={`flex flex-col items-center justify-center p-6 rounded-xl border-2 transition-all ${
                theme === "dark" ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/50"
              }`}
            >
              <Moon className={`h-8 w-8 mb-3 ${theme === "dark" ? "text-primary" : "text-muted-foreground"}`} />
              <span className="font-medium">Dark Mode</span>
            </button>
            
            <button
              onClick={() => setTheme("system")}
              className={`flex flex-col items-center justify-center p-6 rounded-xl border-2 transition-all ${
                theme === "system" ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/50"
              }`}
            >
              <Laptop className={`h-8 w-8 mb-3 ${theme === "system" ? "text-primary" : "text-muted-foreground"}`} />
              <span className="font-medium">System</span>
            </button>
          </div>
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-1">Account</h2>
          <p className="text-sm text-muted-foreground mb-4">Manage your account details and subscription.</p>
          
          <Card className="bg-card/50 border-border/50 shadow-none">
            <CardHeader>
              <CardTitle className="text-base">Demo Account</CardTitle>
              <CardDescription>You are currently using the demo account.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground block mb-1">Email</span>
                  <span className="font-medium">demo@noteflow.ai</span>
                </div>
                <div>
                  <span className="text-muted-foreground block mb-1">Plan</span>
                  <span className="font-medium inline-flex items-center px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs">
                    Pro Builder
                  </span>
                </div>
              </div>
              
              <div className="pt-4 border-t border-border/50">
                <Button variant="outline">Sign Out</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
