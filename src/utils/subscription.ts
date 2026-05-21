import * as Linking from "expo-linking";

export const getSubscriptionCallbackUrl = () =>
  Linking.createURL("/subscription/callback");

export const getSubscriptionReference = (params: {
  reference?: string | string[];
  trxref?: string | string[];
  session_id?: string | string[];
}) => {
  const value = params.reference || params.trxref || params.session_id;

  if (Array.isArray(value)) {
    return value[0] || null;
  }

  return value || null;
};

export const formatSubscriptionDate = (value?: string | null) => {
  if (!value) {
    return null;
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed.toLocaleDateString();
};
