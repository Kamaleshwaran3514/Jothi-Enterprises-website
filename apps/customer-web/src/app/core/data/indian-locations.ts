/** Curated Indian locations used for address autocomplete. Sorted alphabetically. */
export const INDIAN_CITIES: string[] = [
  'Agra', 'Ahmedabad', 'Ajmer', 'Aligarh', 'Allahabad', 'Amritsar', 'Aurangabad',
  'Bareilly', 'Belagavi', 'Bengaluru', 'Bhopal', 'Bhubaneswar', 'Bikaner',
  'Chandigarh', 'Chennai', 'Coimbatore', 'Cuttack', 'Dehradun', 'Delhi',
  'Dhanbad', 'Erode', 'Faridabad', 'Gandhinagar', 'Gaya', 'Ghaziabad', 'Goa',
  'Gurugram', 'Guwahati', 'Gwalior', 'Hubballi', 'Hyderabad', 'Indore', 'Jaipur',
  'Jalandhar', 'Jammu', 'Jamshedpur', 'Jodhpur', 'Kanpur', 'Karnal', 'Kochi',
  'Kolhapur', 'Kolkata', 'Kota', 'Kozhikode', 'Lucknow', 'Ludhiana', 'Madurai',
  'Mangaluru', 'Meerut', 'Mumbai', 'Mysuru', 'Nagpur', 'Nashik', 'Navi Mumbai',
  'Noida', 'Patna', 'Pimpri-Chinchwad', 'Pondicherry', 'Pune', 'Raipur', 'Rajkot',
  'Ranchi', 'Salem', 'Shimla', 'Siliguri', 'Solapur', 'Srinagar', 'Surat',
  'Thane', 'Thiruvananthapuram', 'Tiruchirappalli', 'Tirunelveli', 'Vadodara',
  'Varanasi', 'Vellore', 'Vijayawada', 'Visakhapatnam', 'Warangal',
].sort((a, b) => a.localeCompare(b));

export const INDIAN_STATES: string[] = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam',
  'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir',
  'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Madhya Pradesh', 'Maharashtra',
  'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh',
  'Uttarakhand', 'West Bengal',
].sort((a, b) => a.localeCompare(b));

export const ADDRESS_LABELS: string[] = ['Home', 'Office', 'Other', 'Parents', 'Permanent', 'Temporary'];
