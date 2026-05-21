export const ANALYTICS_PERIOD_OPTIONS = [
    { value: "7d", label: "7 Days", maxDays: 7 },
    { value: "30d", label: "30 Days", maxDays: 30 },
    { value: "90d", label: "3 Months", maxDays: 90 },
    { value: "1y", label: "1 Year", maxDays: 365 },
    { value: "custom", label: "Custom", maxDays: null },
] as const;

/**
 * Get start date based on the selected period
 * @param period - Time period ('7d', '30d', '90d', '1y', or 'custom')
 * @returns ISO date string for the start date
 */
export const getStartDate = (period: string): string => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const periodMap: Record<string, () => Date> = {
        "7d": () => {
            const date = new Date(today);
            date.setDate(date.getDate() - 7);
            return date;
        },
        "30d": () => {
            const date = new Date(today);
            date.setDate(date.getDate() - 30);
            return date;
        },
        "90d": () => {
            const date = new Date(today);
            date.setMonth(date.getMonth() - 3);
            return date;
        },
        "1y": () => {
            const date = new Date(today);
            date.setFullYear(date.getFullYear() - 1);
            return date;
        },
        custom: () => new Date("2000-01-01"),
    };

    const getDate = periodMap[period] || periodMap["7d"];
    return getDate().toISOString();
};

export const salesChannels = [
    {
        id: "walk_in",
        name: "Walk-in",
        icon: "storefront-outline",
        description: "Customer visited physical store",
    },
    {
        id: "phone",
        name: "Phone contact",
        icon: "call-outline",
        description: "Direct phone contact",
    },
    {
        id: "instagram",
        name: "Instagram",
        icon: "logo-instagram",
        description: "Instagram referral",
    },
    {
        id: "facebook",
        name: "Facebook",
        icon: "logo-facebook",
        description: "Facebook page or ads",
    },
    {
        id: "tiktok",
        name: "TikTok",
        icon: "logo-tiktok",
        description: "TikTok content or ads",
    },
    {
        id: "pinterest",
        name: "Pinterest",
        icon: "logo-pinterest",
        description: "Pinterest pins or ads",
    },
    {
        id: "whatsapp",
        name: "WhatsApp",
        icon: "logo-whatsapp",
        description: "Direct messaging",
    },
    {
        id: "referral",
        name: "Referral",
        icon: "people-outline",
        description: "Referred by existing customer",
    },
    {
        id: "other",
        name: "Other",
        icon: "sparkles-outline",
        description: "Custom source",
    },
];
