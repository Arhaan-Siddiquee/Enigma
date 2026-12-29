import { Work_Sans } from "next/font/google";

import "./globals.css";

export const metadata = {
  title: "Enigma — Collaborative design editor",
  description:
    "Design interfaces, prototype flows and animate layers in the browser. Work locally or invite collaborators to a private file.",
};

const workSans = Work_Sans({
  subsets: ["latin"],
  variable: "--font-work-sans",
  weight: ["400", "600", "700"],
});

const RootLayout = ({ children }: { children: React.ReactNode }) => (
  <html lang='en'>
    <body className={`${workSans.className} ${workSans.variable}`}>
      {children}
    </body>
  </html>
);

export default RootLayout;
