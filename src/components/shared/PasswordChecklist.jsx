import { Circle, CircleCheck } from "lucide-react";
import { PASSWORD_RULES } from "../../utils/passwordRules";

const PasswordChecklist = ({ password = "", className = "" }) => (
  // wraps onto more lines when narrow
  <ul className={`flex flex-wrap gap-x-4 gap-y-1 ${className}`} aria-label="Password requirements">
    {PASSWORD_RULES.map(({ label, test }) => {
      const isMet = test(password);

      return (
        <li key={label} className={`flex items-center gap-1.5 text-xs ${isMet ? "text-[#22C55E]" : "text-muted"}`}>
          {isMet ? <CircleCheck size={13} className="shrink-0" /> : <Circle size={13} className="shrink-0" />}
          {label}
          <span className="sr-only">{isMet ? "(met)" : "(not met)"}</span>
        </li>
      );
    })}
  </ul>
);

export default PasswordChecklist;
