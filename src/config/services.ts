/**
 * Repair and maintenance services shown on the homepage and /repairs.
 * Confirmed by Coral Technologies on 4 November 2026.
 */
export const repairServices = [
  {
    title: "Screen replacement and repairs",
    detail:
      "Cracked, dim, flickering or blank laptop screens repaired or replaced.",
  },
  {
    title: "Keyboard replacement and repairs",
    detail: "Missing, sticking or unresponsive keys fixed, or the keyboard replaced.",
  },
  {
    title: "Battery and charging repairs",
    detail:
      "Batteries that drain quickly or won't charge, plus faulty chargers and charging ports.",
  },
  {
    title: "RAM and SSD upgrades",
    detail: "More memory and faster SSD storage to make your laptop quicker.",
  },
  {
    title: "Windows installation and software support",
    detail:
      "Windows installation, slow systems, virus removal and help setting up your software.",
  },
  {
    title: "Cleaning and maintenance",
    detail:
      "Internal dust cleaning and cooling care for laptops that run hot or noisy.",
  },
] as const;

/** Repair quotation policy, confirmed by Coral Technologies. */
export const repairQuotePromise = "We tell you the cost before any work starts.";
