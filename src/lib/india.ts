export const INDIAN_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir",
  "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

export type Address = {
  email: string;
  phone: string;
  name: string;
  address1: string;
  address2?: string;
  city: string;
  state: string;
  pincode: string;
};

export function validateAddress(a: Partial<Address>) {
  const errors: Partial<Record<keyof Address, string>> = {};
  if (!a.email || !/^\S+@\S+\.\S+$/.test(a.email)) errors.email = "Enter a valid email";
  if (!a.phone || !/^[6-9]\d{9}$/.test(a.phone)) errors.phone = "Enter a 10-digit mobile number";
  if (!a.name || a.name.trim().length < 2) errors.name = "Enter your full name";
  if (!a.address1 || a.address1.trim().length < 5) errors.address1 = "Enter your house / street address";
  if (!a.city || a.city.trim().length < 2) errors.city = "Enter your city";
  if (!a.state || !INDIAN_STATES.includes(a.state)) errors.state = "Select your state";
  if (!a.pincode || !/^[1-9]\d{5}$/.test(a.pincode)) errors.pincode = "Enter a 6-digit pincode";
  return errors;
}
