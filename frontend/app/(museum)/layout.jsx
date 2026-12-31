// Lab 9 (Next.js): a nested layout for the (museum) route group. Every museum page shares the header (Frame) and the AuthProvider context.
import Frame from "@/components/Frame";
import { AuthProvider } from "@/context/AuthContext";

export default function Layout({ children }) {
  return (
    <AuthProvider>
      <Frame>{children}</Frame>
    </AuthProvider>
  );
}
