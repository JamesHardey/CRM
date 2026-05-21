export const SUBSCRIPTION_INTERVALS = [
    { id: 'monthly', label: 'Monthly' },
    { id: 'quarterly', label: '3 Months' },
    { id: 'biannually', label: '6 Months' },
    { id: 'annually', label: 'Yearly' },
];

export const PLAN_FEATURES = {
    Starter: [
      "Limited Customers",
      "Monthly orders and invoices",
      "Inventory tracking",
      "Shareable Shop Link",
      "Payment status tracking",
    ],
    Nano: [
      "Unlimited Customers",
      "Downloadable order and invoice PDFs",
      "Manage Exchange Rates",
      "30 orders, invoices, and products monthly",
      "Analytics for the last 30 days",
    ],
    Growth: [
      "Unlimited core business records",
      "Automated notifications",
      "Full analytics access",
      "Multiple phone numbers",
      "Video uploads for products",
    ],
    Professional: [
      "Multi-User/Staff Access",
      "4 included staff seats",
      "Custom business branding",
      "Priority support",
      "Extra paid staff slots",
    ],
};

export const PLAN_DESCRIPTIONS = {
    Starter: "Perfect for getting started with your creative business.",
    Nano: "For growing independent tailors.",
    Growth: "Everything you need to scale your fashion brand.",
    Professional: "Tailored solutions for large fashion houses and franchises.",
};

export const PLAN_LEVELS: Record<string, number> = {
    Starter: 0,
    Nano: 1,
    Growth: 2,
    Professional: 3,
};
