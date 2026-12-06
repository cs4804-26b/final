import "./globals.css";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";


export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
      // <html lang="en">
      <body className="min-h-full flex flex-col ">
      <SidebarProvider className="[--sidebar-width:40rem] [--sidebar-width-mobile:20rem]">
        <div className="flex-1">
          {children}
          <header className="flex items-center">
            <SidebarTrigger className="ml-auto flex justify-start" />
          </header>
        </div>
        <AppSidebar />
      </SidebarProvider>
      </body>
      // </html>
  );
}

