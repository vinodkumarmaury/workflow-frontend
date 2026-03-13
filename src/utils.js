// Maps product names to replacement categories for lookup.
// In production this would come from the database.
const categoryMap = {
  P101: "Earbuds",
  P102: "Cables",
  P103: "Phone Cover",
  P201: "Fitness Band",
  P202: "Bottle",
  P301: "Monitor",
  P302: "HDMI",
  P401: "Yoga Mat",
  P402: "Resistance Bands",
};

export function getCategoryForProduct(productId) {
  return categoryMap[productId] || "General";
}

export function formatCurrency(amount) {
  return `₹${Number(amount).toLocaleString("en-IN")}`;
}

export function daysBetween(date1, date2) {
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  return Math.floor((d2 - d1) / (1000 * 60 * 60 * 24));
}
