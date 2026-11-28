import type { Metadata } from "next";
import "@fontsource/archivo-black/latin-400.css";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-600.css";
import OpeningScreen from "../components/OpeningScreen";
import "./site.css";
export const metadata: Metadata = {
  title: {
    default: "EJECTA — An exhibition in scale",
    template: "%s · EJECTA",
  },
  description:
    "Explore the journey from a popcorn kernel to volcanic ash, then identify real microscope specimens.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <OpeningScreen />
        {children}
      </body>
    </html>
  );
}
