import { getPasswordError } from "../../../../utils/passwordRules";

export const EMPTY_ACCOUNT = {
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
};

export const validateAccount = ({ password, confirmPassword }) => {
  const errors = {};

  const passwordProblem = getPasswordError(password);
  if (passwordProblem) errors.password = passwordProblem;

  if (confirmPassword !== password) errors.confirmPassword = "Passwords do not match";

  return errors;
};
