// Lab 9 (Next.js): the root layout. It wraps every page in <html>/<body> and loads the fonts and global CSS (Lab 1).
import "@fontsource/archivo-black/latin-400.css";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-600.css";
import OpeningScreen from "../components/OpeningScreen";
import "./site.css";
export const metadata = {
  title: {
    default: "EJECTA — An exhibition in scale",
    template: "%s · EJECTA",
  },
  description:
    "Explore the journey from a popcorn kernel to volcanic ash, then identify real microscope specimens.",
};
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <OpeningScreen />
        {children}
      </body>
    </html>
  );
}
