export function validateEmail(email) {
  if (!email.trim()) return 'Email is required';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Please enter a valid email address';
  return null;
}

export function validatePassword(password, isRequired = true) {
  if (!password) return isRequired ? 'Password is required' : null;
  if (password.length < 8) return 'Password must be at least 8 characters';
  return null;
}

export function validateConfirmPassword(password, confirmPassword, isRequired = true) {
  if (!confirmPassword) return isRequired ? 'Please confirm your password' : null;
  if (password !== confirmPassword) return 'Passwords do not match';
  return null;
}

export function validateName(name) {
  if (!name.trim()) return 'Full name is required';
  if (name.trim().length < 2) return 'Name must be at least 2 characters';
  if (name.trim().length > 50) return 'Name must be 50 characters or less';
  if (!/^[a-zA-Z\s'-]+$/.test(name.trim())) return 'Name can only contain letters, spaces, hyphens, and apostrophes';
  return null;
}

export function validatePhone(phone) {
  if (!phone.trim()) return 'Phone number is required';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 11 || digits.length > 15) return 'Phone number must contain 11 to 15 digits';
  return null;
}

export function validateCountry(country) {
  if (!country.trim()) return 'Country is required';
  if (country.trim().length < 2) return 'Country name is too short';
  if (country.trim().length > 50) return 'Country name is too long';
  if (!/^[a-zA-Z\s'-]+$/.test(country.trim())) return 'Country can only contain letters, spaces, hyphens, and apostrophes';
  return null;
}

export function validateRequired(value, fieldName = 'This field') {
  if (!value || !value.toString().trim()) return `${fieldName} is required`;
  return null;
}

export function validateCheckIn(checkIn, today) {
  if (!checkIn) return 'Arrival date is required';
  if (checkIn < today) return 'Arrival must be today or a later date';
  return null;
}

export function validateCheckOut(checkIn, checkOut) {
  if (!checkOut) return 'Departure date is required';
  if (!checkIn) return null;
  if (checkOut <= checkIn) return 'Departure must be at least one day after arrival';
  return null;
}

export function validateGuests(guests, maxGuests) {
  if (!guests) return 'Number of guests is required';
  const num = Number(guests);
  if (isNaN(num) || num < 1) return 'At least 1 guest is required';
  if (maxGuests && num > maxGuests) return `Maximum ${maxGuests} guests allowed for this room`;
  return null;
}

export function validateMinLength(value, min, fieldName = 'This field') {
  if (!value) return null;
  if (value.toString().trim().length < min) return `${fieldName} must be at least ${min} characters`;
  return null;
}

export function validateNumber(value, fieldName = 'This field') {
  if (value === '' || value === null || value === undefined) return null;
  if (isNaN(Number(value))) return `${fieldName} must be a valid number`;
  return null;
}

export function validatePositiveNumber(value, fieldName = 'This field') {
  const numError = validateNumber(value, fieldName);
  if (numError) return numError;
  if (Number(value) <= 0) return `${fieldName} must be greater than zero`;
  return null;
}

export const fieldValidators = {
  email: validateEmail,
  password: (v) => validatePassword(v, true),
  confirmPassword: (v, form) => validateConfirmPassword(form.password, v, true),
  name: validateName,
  phone: validatePhone,
  country: validateCountry,
  checkIn: (v, form) => validateCheckIn(v, form.today),
  checkOut: (v, form) => validateCheckOut(form.checkIn, v),
  guests: (v, form) => validateGuests(v, form.maxGuests),
};

export function validateField(name, value, formData = {}) {
  const validator = fieldValidators[name];
  if (validator) {
    return validator(value, formData);
  }
  return validateRequired(value, name);
}

export function validateForm(formData, fields) {
  const errors = {};
  let isValid = true;
  
  for (const field of fields) {
    const error = validateField(field, formData[field], formData);
    if (error) {
      errors[field] = error;
      isValid = false;
    }
  }
  
  return { isValid, errors };
}

export const bookingStep1Fields = ['checkIn', 'checkOut', 'guests'];
export const bookingStep2Fields = ['name', 'email', 'phone', 'country', 'password', 'confirmPassword'];
export const loginFields = ['email', 'password'];
export const signupFields = ['name', 'email', 'phone', 'password', 'confirmPassword'];
export const contactFields = ['name', 'email', 'subject', 'message'];
export const profileFields = ['name', 'email', 'phone', 'country'];