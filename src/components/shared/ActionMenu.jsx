import { Children, cloneElement } from "react";
import { ChevronDown } from "lucide-react";
import Button from "./Button";
import Dropdown from "./Dropdown";

// the actions every table row uses
const ActionMenu = ({ children, ariaLabel, className = "" }) => {
  // hidden actions are not counted
  const actions = Children.toArray(children);

  // one action needs no menu
  if (actions.length <= 1) return actions[0] ? cloneElement(actions[0], { variant: "menuTrigger", className }) : null;

  return (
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
      {actions}
    </Dropdown>
  );
};

export default ActionMenu;
