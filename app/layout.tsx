import "./globals.css";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";


export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
     <html lang="en">
      <body className="h-svh overflow-hidden">
      <SidebarProvider className="h-svh min-h-0 overflow-hidden [--sidebar-width:40rem] [--sidebar-width-mobile:20rem]">
        <div className="relative flex h-full min-w-0 flex-1 flex-col overflow-hidden">
          {children}
          <div className="absolute top-20 right-3 z-[1000] rounded-md bg-gray-100 shadow-sm">
            <SidebarTrigger />
          </div>
        </div>
        <AppSidebar />
      </SidebarProvider>
      </body>
      </html>
  );
}

