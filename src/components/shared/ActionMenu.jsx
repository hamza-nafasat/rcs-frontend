import { ChevronDown } from "lucide-react";
import Button from "./Button";
import Dropdown from "./Dropdown";

// the menu every table row uses
const ActionMenu = ({ children, ariaLabel, className = "" }) => (
  <Dropdown
    align="right"
    className={className}
    portalClassName="w-48"
    trigger={
      <Button
        variant="menuTrigger"
        icon={<ChevronDown size={16} className="shrink-0 transition-transform group-aria-expanded:rotate-180" />}
        iconPosition="right"
        aria-label={ariaLabel}
      >
        Action
      </Button>
    }
  >
    {children}
  </Dropdown>
);

export default ActionMenu;
