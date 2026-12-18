// the api allows this many
const MAX_RECIPIENTS = 100;

// waiting applicants, per brand and state
const groupsToNotify = (applications = []) => {
  const groups = new Map();

  applications.forEach((application) => {
    if (!application?.isStateOpen || application?.notifiedAt) return;

    const key = `${application.franchisor}-${application.state.toLowerCase()}`;
    const group = groups.get(key) ?? {
      key,
      state: application.state,
      brandName: application.brandName,
      applicants: [],
    };
    groups.set(key, { ...group, applicants: [...group.applicants, application] });
  });

  return [...groups.values()];
};

// the email before anyone edits it
const defaultEmailOf = ({ state, brandName, applicants = [] }) => ({
  ids: applicants.slice(0, MAX_RECIPIENTS).map((applicant) => applicant._id),
  subject: `${brandName} Is Now Accepting Franchise Applications in ${state}`,
  message: `Thank you for your earlier interest in opening a ${brandName} franchise in ${state}. At that time we were not operating in your state.

We are pleased to let you know that ${brandName} is now open in ${state}, and we are accepting franchise applications there.

If you are still interested, please submit your application again through our website. If you have any questions, simply reply to this email.

Kind regards,
The ${brandName} Team`,
});

export { defaultEmailOf, groupsToNotify, MAX_RECIPIENTS };
