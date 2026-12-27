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

// First digits of a pincode -> state. Three-digit entries win over two-digit ones.
// Areas that share a prefix across states are left out, so nothing wrong is filled in.
const PIN_PREFIX: Record<string, string> = {
  "11": "Delhi", "17": "Himachal Pradesh", "18": "Jammu and Kashmir", "190": "Jammu and Kashmir", "191": "Jammu and Kashmir",
  "192": "Jammu and Kashmir", "193": "Jammu and Kashmir", "194": "Ladakh", "12": "Haryana", "13": "Haryana", "141": "Punjab", "142": "Punjab", "143": "Punjab",
  "144": "Punjab", "145": "Punjab", "146": "Punjab", "147": "Punjab", "148": "Punjab", "15": "Punjab",
  "20": "Uttar Pradesh", "21": "Uttar Pradesh", "22": "Uttar Pradesh", "23": "Uttar Pradesh", "25": "Uttar Pradesh", "27": "Uttar Pradesh", "28": "Uttar Pradesh",
  "30": "Rajasthan", "31": "Rajasthan", "32": "Rajasthan", "33": "Rajasthan", "34": "Rajasthan",
  "36": "Gujarat", "37": "Gujarat", "38": "Gujarat", "39": "Gujarat", "396": "", "403": "Goa",
  "40": "Maharashtra", "41": "Maharashtra", "42": "Maharashtra", "43": "Maharashtra", "44": "Maharashtra",
  "45": "Madhya Pradesh", "46": "Madhya Pradesh", "47": "Madhya Pradesh", "48": "Madhya Pradesh", "49": "Chhattisgarh",
  "50": "Telangana", "51": "Andhra Pradesh", "52": "Andhra Pradesh", "53": "Andhra Pradesh",
  "56": "Karnataka", "57": "Karnataka", "58": "Karnataka", "59": "Karnataka",
  "605": "", "607": "", "609": "", "60": "Tamil Nadu", "61": "Tamil Nadu", "62": "Tamil Nadu", "63": "Tamil Nadu", "64": "Tamil Nadu",
  "673": "", "682": "", "67": "Kerala", "68": "Kerala", "69": "Kerala",
  "737": "Sikkim", "744": "Andaman and Nicobar Islands", "70": "West Bengal", "71": "West Bengal", "72": "West Bengal", "73": "West Bengal", "74": "West Bengal",
  "75": "Odisha", "76": "Odisha", "77": "Odisha", "78": "Assam", "790": "Arunachal Pradesh", "791": "Arunachal Pradesh", "792": "Arunachal Pradesh",
  "793": "Meghalaya", "794": "Meghalaya", "795": "Manipur", "796": "Mizoram", "797": "Nagaland", "798": "Nagaland", "799": "Tripura",
  "80": "Bihar", "84": "Bihar", "85": "Bihar",
};

/** Best guess at the state for a full pincode, or null when it isn't clear-cut. */
export const stateForPincode = (pin: string) =>
  /^[1-9]\d{5}$/.test(pin) ? PIN_PREFIX[pin.slice(0, 3)] ?? PIN_PREFIX[pin.slice(0, 2)] ?? null : null;
