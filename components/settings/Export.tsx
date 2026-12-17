import { Download } from "lucide-react";
import { exportToPdf } from "@/lib/utils";

import { Button } from "../ui/button";

const Export = () => (
  <div className='editor-export'>
    <Button onClick={exportToPdf}>
      <Download size={16} aria-hidden='true' />
      Export to PDF
    </Button>
  </div>
);

export default Export;
