// Lab 9: a route group "(private)" with its own nested layout.
// The folder name does not appear in the URL, so /studio stays /studio,
// but every page inside it is wrapped in <ProtectedRoute>.
import ProtectedRoute from "@/components/ProtectedRoute";

export default function PrivateLayout({ children }) {
  return <ProtectedRoute>{children}</ProtectedRoute>;
}
