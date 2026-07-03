// Configuration for API endpoints
const isDevelopment = process.env.NODE_ENV === "development";

export const API_BASE_URL = isDevelopment
  ? "http://192.168.0.19:3500"
  : process.env.REACT_APP_API_URL || "http://192.168.0.19:3500";

export default {
  API_BASE_URL,
};
