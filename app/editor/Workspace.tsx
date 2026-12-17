import { TooltipProvider } from "@/components/ui/tooltip";
import App from "../App";
import Room from "../Room";

export default function Workspace() {
  return (
    <Room>
      <TooltipProvider>
        <App />
      </TooltipProvider>
    </Room>
  );
}
