// shares of the page, zoom safe
const SIGNATURE_WIDTH_RATIO = 0.26;
const TEXT_SIZE_RATIO = 0.022;

// where it landed on the page
const dropRatios = (event, element) => {
  const rect = element.getBoundingClientRect();
  return {
    xRatio: (event.clientX - rect.left) / rect.width,
    yRatio: (event.clientY - rect.top) / rect.height,
  };
};

export { dropRatios, SIGNATURE_WIDTH_RATIO, TEXT_SIZE_RATIO };
