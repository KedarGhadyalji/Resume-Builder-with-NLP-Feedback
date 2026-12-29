const KEY = "aiConsent";

// Ask once per browser before any resume text goes to the outside AI provider.
export const confirmAiUse = () => {
  if (localStorage.getItem(KEY)) return true;
  const agreed = window.confirm(
    "This sends the text to a third-party AI provider, under its own terms. It may include your name and contact details. Continue?",
  );
  if (agreed) localStorage.setItem(KEY, new Date().toISOString());
  return agreed;
};

export const withdrawAiConsent = () => localStorage.removeItem(KEY);
