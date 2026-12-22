// must match the backend rules
const PASSWORD_MIN_LENGTH = 8;

// shown as a live checklist
const PASSWORD_RULES = [
  { label: `At least ${PASSWORD_MIN_LENGTH} characters`, test: (password) => password.length >= PASSWORD_MIN_LENGTH },
  { label: "One uppercase letter", test: (password) => /[A-Z]/.test(password) },
  { label: "One lowercase letter", test: (password) => /[a-z]/.test(password) },
  { label: "One number", test: (password) => /[0-9]/.test(password) },
  { label: "One special character", test: (password) => /[^A-Za-z0-9]/.test(password) },
];

// an error message, or empty
const getPasswordError = (password = "") => {
  if (password.length < PASSWORD_MIN_LENGTH) return `Password must be at least ${PASSWORD_MIN_LENGTH} characters`;
  if (!PASSWORD_RULES.every(({ test }) => test(password)))
    return "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character";
  return "";
};

export { PASSWORD_RULES, getPasswordError };
