// Majestic Car Wash: real menu, prices, hours and reviews, taken from the current site.

export const PHONE = "(323) 933-7393";
export const TEL = "tel:+13239337393";
export const ADDRESS = ["8017 W 3rd Street", "Los Angeles, CA 90048"];
export const DIRECTIONS = "https://www.google.com/maps/dir/?api=1&destination=Majestic+Car+Wash+8017+W+3rd+St+Los+Angeles+CA+90048";
export const YELP = "https://www.yelp.com/biz/majestic-car-wash-los-angeles";
export const INSTAGRAM = "https://www.instagram.com/majesticcarwash8017/";
export const FACEBOOK = "https://www.facebook.com/majesticcarwash/";

// 0 = Sunday. [open, close] in 24h local time (America/Los_Angeles)
export const HOURS: [number, number][] = [[8, 17], [8, 18], [8, 18], [8, 18], [8, 18], [8, 18], [8, 18]];

export const BAND = [
  "Thursday Special $27.99",
  "Senior Special $24.99",
  "Student Special $28.99",
  "Uber / Lyft $28.99",
  "Shell gas on-site",
  "Gift certificates available",
];

export const STATEMENT =
  "Every car gets a foaming presoak, a hand wash, a spot-free rinse and a careful towel dry, finished by our crew. It’s a level of attention an automated tunnel alone can’t match.";

export const STEPS = [
  { n: "01", title: "Foaming presoak", body: "A thick foam loosens road film and grime before anything touches the paint.", img: "/premium/step-presoak.jpg" },
  { n: "02", title: "Hand wash", body: "Our crew washes by hand, panel by panel, with real attention to detail and less risk to your paint.", img: "/premium/step-handwash.jpg" },
  { n: "03", title: "Spot-free rinse", body: "Filtered water rinses clean and dries without leaving spots behind.", img: "/premium/step-rinse.jpg" },
  { n: "04", title: "Towel & turbo dry", body: "A careful towel dry and turbo dry, then windows, dash and cup holders wiped down.", img: "/premium/step-dry.jpg" },
];

export const TIERS = [
  {
    name: "Silver",
    tag: "The essential hand wash",
    price: "31.99",
    items: ["100% Hand Wash", "Foaming Presoak", "Spot-Free Rinse", "Vacuum", "Wipe Down Dashboard & Cup Holders", "Clean Windows"],
    note: "Thursday Special $27.99",
  },
  {
    name: "Gold",
    tag: "Shine & protection added",
    price: "36.99",
    items: ["Everything in Silver", "Triple Shine (Wax Protection)", "Blazin’ Glaze", "Tire Dressing", "Air Freshener", "Turbo Dry"],
    note: "Most popular wash",
    hot: true,
  },
  {
    name: "Diamond",
    tag: "The full-protection wash",
    price: "41.99",
    items: ["Everything in Gold", "Fire: Clean & Protect", "Ice: Instant Shine", "Exterior Dressing", "Spot-Free Rinse & Turbo Dry"],
    note: "Top-tier protection",
  },
];

export const DETAILS = [
  { name: "Hand Wash (No Tunnel)", price: "$50", body: "Full hand wash, vacuum, wipe all inside, clean all windows, towel-dry exterior, door jams & trunk, wheel brightener, tire shine." },
  { name: "Super Clean", price: "$79.99", body: "Silver wash, clean door panels & seats, extra vacuum, exterior dressing, air freshener, wipe all inside, shampoo floor mats." },
  { name: "Hand Wax", price: "$79.99", body: "Silver wash, carnauba paste wax, wheel brightener, tire shine." },
  { name: "Seats or Carpet Shampoo", price: "$140.00", body: "Silver wash, carpet or seat shampoo, 4 mats, tire shine, air freshener." },
  { name: "Clay & Wax", price: "$179.99", body: "Silver wash, clay oxidation removal & overspray, carnauba wax, tire dressing, air freshener." },
  { name: "Interior Shampoo", price: "$199.99", body: "Silver wash, shampoo everything inside (dashboard, doors, seats, trunk & carpet mats), leather treatment, tire shine, air freshener." },
  { name: "Exterior Detail", price: "$249.99", body: "Custom polish, remove oxidation, water spots, tar & overspray, buffing & wax, exterior dressing, wheel brightener." },
  { name: "Complete Detail", price: "$349.99", body: "Int. & Ext. Package: the works, inside and out. Extra for SUVs, minivans, vans & trucks. Mats $3 each & up." },
];

export const ALACARTE = [
  ["Custom Wash", "$39.99 & up"],
  ["Rims", "$20.99 & up"],
  ["Leather Treatment", "$94.99 & up"],
  ["Interior Dressing", "$30.00"],
  ["Exterior Dressing", "$15.00"],
  ["Tire Dressing", "$5.00"],
  ["Headlights", "$49.99 & up"],
  ["Floor Mats", "$3.00 each & up"],
];

export const CLUB = [
  { name: "Majestic Club", price: "24", tag: "Member pricing & perks", items: ["10% off every wash & detail service", "Free air freshener each visit", "No contracts, cancel anytime"] },
  { name: "Club Plus", price: "44", tag: "1 wash included + bigger savings", items: ["Everything in Majestic Club, plus:", "1 Full Service Wash included each month", "15% off additional washes & details"], hot: true },
  { name: "Club Elite", price: "89", tag: "Most washes + best savings", items: ["Everything in Club Plus, plus:", "2 Full Service Washes included each month", "20% off everything else", "Free tire shine on every visit"] },
];

export const WEEKLY = [
  { off: "$4 off", name: "Thursday Special", price: "$27.99" },
  { off: "$7 off", name: "Senior Special", price: "$24.99" },
  { off: "$3 off", name: "Student Special", price: "$28.99" },
  { off: "$3 off", name: "Uber / Lyft", price: "$28.99" },
];

export const SAVE = [
  { name: "Frequent Wash Card", body: "Ask the cashier for your card. We punch it every visit, and your reward wash is on us." },
  { name: "Wash Books (10-Pack)", body: "Save $2.50 per wash when you buy a book of 10. Blue (Silver) $294.90, Yellow (Gold) $344.90, Pink (Diamond) $394.90." },
  { name: "Rain Checks", body: "Weather turn on you right after a wash? Ask for a rain check and come back for a fresh one." },
  { name: "Gift Certificates", body: "Available for car wash services. Cannot be combined with coupons." },
  { name: "Gas Discount", body: "Save 10¢/gal on Shell fuel when you purchase a wash (top-off / fill-up only)." },
];

export const REVIEWS = [
  { quote: "My car looked brand new.", name: "S S.", when: "April 2026" },
  { quote: "They have a customer for life.", name: "Emily L.", when: "January 2024" },
  { quote: "Javier and his team made it work.", name: "Angel P.", when: "July 2023" },
  { quote: "Love a nice sparkly car at the end.", name: "Nycole H.", when: "August 2020" },
];

export const NAV = [
  { label: "Washes", href: "#washes" },
  { label: "Detailing", href: "#detailing" },
  { label: "Club", href: "#club" },
  { label: "Specials", href: "#specials" },
  { label: "Visit", href: "#visit" },
];
